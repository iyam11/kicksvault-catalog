import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

async function ensureOrdersTable() {
  if (!connectionString) {
    throw new Error("Missing DATABASE_URL or POSTGRES_URL environment variable");
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      condition_type TEXT NOT NULL,
      price BIGINT NOT NULL,
      customer_name VARCHAR(120) NOT NULL,
      customer_email VARCHAR(160) NOT NULL,
      payment_method VARCHAR(40) NOT NULL,
      payment_reference VARCHAR(60) NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'Menunggu Pembayaran (Simulasi)',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
}

export async function GET() {
  try {
    await ensureOrdersTable();
    const result = await pool.query(
      `SELECT id, product_id, product_name, condition_type, price, customer_name, customer_email, payment_method, payment_reference, status, created_at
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
  try {
    const body = await request.json();
    const productId = body.product_id ? Number(body.product_id) : null;
    const productName = String(body.product_name || "").trim();
    const conditionType = String(body.condition_type || "BNIB").trim();
    const price = Number(body.price);
    const customerName = String(body.customer_name || "").trim();
    const customerEmail = String(body.customer_email || "").trim().toLowerCase();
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

    await ensureOrdersTable();

    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const paymentReference =
      customRef ||
      (paymentMethod === "Transfer BCA"
        ? `BCA-8890${randomCode}`
        : paymentMethod === "Virtual Account"
        ? `88080${randomCode}123`
        : `QRIS-KV${randomCode}`);

    const inserted = await pool.query(
      `INSERT INTO orders (
         product_id, product_name, condition_type, price,
         customer_name, customer_email, payment_method, payment_reference, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, product_id, product_name, condition_type, price, customer_name, customer_email, payment_method, payment_reference, status, created_at`,
      [
        productId,
        productName,
        conditionType,
        price,
        customerName,
        customerEmail,
        paymentMethod,
        paymentReference,
        "Lunas (Simulasi)",
      ]
    );

    return NextResponse.json(
      { order: inserted.rows[0], message: "Pesanan berhasil dicatat." },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan pesanan.",
      },
      { status: 500 }
    );
  }
}