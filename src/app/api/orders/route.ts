import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

async function ensureOrdersTable() {
  if (!connectionString) {
    throw new Error("Missing DATABASE_URL or POSTGRES_URL environment variable");
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      condition_type TEXT NOT NULL DEFAULT 'BNIB',
      price BIGINT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 1,
      description TEXT,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  await pool.query(`
    ALTER TABLE products
    ADD COLUMN IF NOT EXISTS stock INTEGER NOT NULL DEFAULT 1;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      condition_type TEXT NOT NULL,
      price BIGINT NOT NULL,
      customer_name VARCHAR(120) NOT NULL,
      customer_email VARCHAR(160) NOT NULL,
      recipient_name VARCHAR(120),
      phone VARCHAR(40),
      shipping_address TEXT,
      city VARCHAR(80),
      postal_code VARCHAR(20),
      payment_method VARCHAR(40) NOT NULL,
      payment_reference VARCHAR(60) NOT NULL,
      status VARCHAR(40) NOT NULL DEFAULT 'Menunggu Pembayaran (Simulasi)',
      tracking_number VARCHAR(80),
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  await pool.query(`
    ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS recipient_name VARCHAR(120),
    ADD COLUMN IF NOT EXISTS phone VARCHAR(40),
    ADD COLUMN IF NOT EXISTS shipping_address TEXT,
    ADD COLUMN IF NOT EXISTS city VARCHAR(80),
    ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20),
    ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(80);
  `);
}

export async function GET() {
  try {
    await ensureOrdersTable();
    const result = await pool.query(
      `SELECT id, product_id, product_name, condition_type, price, customer_name, customer_email, recipient_name, phone, shipping_address, city, postal_code, payment_method, payment_reference, status, tracking_number, created_at
       FROM orders
       ORDER BY id DESC`
    );
    return NextResponse.json({ orders: result.rows });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal memuat data pesanan.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const client = await pool.connect();
  try {
    const body = await request.json();
    const productId = body.product_id ? Number(body.product_id) : null;
    const productName = String(body.product_name || "").trim();
    const conditionType = String(body.condition_type || "BNIB").trim();
    const price = Number(body.price);
    const customerName = String(body.customer_name || "").trim();
    const customerEmail = String(body.customer_email || "").trim().toLowerCase();
    const recipientName = String(body.recipient_name || customerName).trim();
    const phone = String(body.phone || "").trim();
    const shippingAddress = String(body.shipping_address || "").trim();
    const city = String(body.city || "").trim();
    const postalCode = String(body.postal_code || "").trim();
    const paymentMethod = String(body.payment_method || "QRIS").trim();
    const customRef = String(body.payment_reference || "").trim();

    if (!productName || Number.isNaN(price) || price <= 0) {
      return NextResponse.json(
        { error: "Data produk atau harga tidak valid." },
        { status: 400 }
      );
    }

    if (!customerName || !customerEmail) {
      return NextResponse.json(
        { error: "Data customer wajib diisi sebelum memesan." },
        { status: 400 }
      );
    }

    if (!recipientName || !phone || !shippingAddress || !city) {
      return NextResponse.json(
        {
          error:
            "Lengkapi nama penerima, nomor HP, alamat, dan kota pengiriman.",
        },
        { status: 400 }
      );
    }

    await ensureOrdersTable();
    await client.query("BEGIN");

    if (productId && !Number.isNaN(productId)) {
      const stockRes = await client.query(
        `UPDATE products
         SET stock = stock - 1
         WHERE id = $1 AND stock > 0
         RETURNING id, stock`,
        [productId]
      );
      if (stockRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return NextResponse.json(
          { error: "Stok sepatu ini sudah habis." },
          { status: 409 }
        );
      }
    }

    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const paymentReference =
      customRef ||
      (paymentMethod === "Transfer BCA"
        ? `BCA-8890${randomCode}`
        : paymentMethod === "Virtual Account"
        ? `88080${randomCode}123`
        : `QRIS-KV${randomCode}`);

    const inserted = await client.query(
      `INSERT INTO orders (
         product_id, product_name, condition_type, price,
         customer_name, customer_email, recipient_name, phone,
         shipping_address, city, postal_code,
         payment_method, payment_reference, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id, product_id, product_name, condition_type, price, customer_name, customer_email, recipient_name, phone, shipping_address, city, postal_code, payment_method, payment_reference, status, tracking_number, created_at`,
      [
        productId,
        productName,
        conditionType,
        price,
        customerName,
        customerEmail,
        recipientName,
        phone,
        shippingAddress,
        city,
        postalCode,
        paymentMethod,
        paymentReference,
        "Lunas (Simulasi)",
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      { order: inserted.rows[0], message: "Pesanan berhasil dicatat." },
      { status: 201 }
    );
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan pesanan.",
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = Number(body.id);
    const status = String(body.status || "").trim();
    const trackingNumber = String(body.tracking_number || "").trim() || null;

    if (!id || Number.isNaN(id) || !status) {
      return NextResponse.json(
        { error: "ID pesanan dan status baru wajib diisi." },
        { status: 400 }
      );
    }

    await ensureOrdersTable();

    const updated = await pool.query(
      `UPDATE orders
       SET status = $1,
           tracking_number = COALESCE($2, tracking_number)
       WHERE id = $3
       RETURNING id, status, tracking_number`,
      [status, trackingNumber, id]
    );

    if (updated.rows.length === 0) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      order: updated.rows[0],
      message: "Status pesanan diperbarui.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status pesanan.",
      },
      { status: 500 }
    );
  }
}