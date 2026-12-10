import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

async function ensureProductsTable() {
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
    ADD COLUMN IF NOT EXISTS image_url TEXT,
    ADD COLUMN IF NOT EXISTS stock INTEGER NOT NULL DEFAULT 1;
  `);
}

export async function GET() {
  try {
    await ensureProductsTable();
    const result = await pool.query(
      `SELECT id, name, condition_type, price, stock, description, image_url, created_at
       FROM products
       ORDER BY id DESC`
    );
    return NextResponse.json({ products: result.rows });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal memuat data produk.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const conditionType = String(body.condition_type || "BNIB").trim();
    const price = Number(body.price);
    const rawStock = body.stock === undefined || body.stock === "" ? 1 : Number(body.stock);
    const stock = Number.isNaN(rawStock) ? 1 : Math.max(0, Math.floor(rawStock));
    const description = String(body.description || "").trim();
    const imageUrl = String(body.image_url || "").trim() || null;

    if (!name || Number.isNaN(price) || price <= 0) {
      return NextResponse.json(
        { error: "Nama sepatu dan harga wajib diisi dengan benar." },
        { status: 400 }
      );
    }

    await ensureProductsTable();

    const inserted = await pool.query(
      `INSERT INTO products (name, condition_type, price, stock, description, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, condition_type, price, stock, description, image_url, created_at`,
      [name, conditionType, price, stock, description, imageUrl]
    );

    return NextResponse.json(
      { product: inserted.rows[0], message: "Produk berhasil ditambahkan." },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan produk.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = Number(body.id);

    if (!id || Number.isNaN(id)) {
      return NextResponse.json(
        { error: "ID produk tidak valid." },
        { status: 400 }
      );
    }

    await ensureProductsTable();

    if (body.stock !== undefined && body.stock !== "") {
      const nextStock = Math.max(0, Math.floor(Number(body.stock)));
      if (Number.isNaN(nextStock)) {
        return NextResponse.json(
          { error: "Jumlah stok tidak valid." },
          { status: 400 }
        );
      }
      const updatedStock = await pool.query(
        `UPDATE products
         SET stock = $1
         WHERE id = $2
         RETURNING id, name, condition_type, price, stock, description, image_url`,
        [nextStock, id]
      );
      if (updatedStock.rows.length === 0) {
        return NextResponse.json(
          { error: "Produk tidak ditemukan." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        product: updatedStock.rows[0],
        message: "Stok produk berhasil diperbarui.",
      });
    }

    const imageUrl = String(body.image_url || "").trim() || null;

    const updated = await pool.query(
      `UPDATE products
       SET image_url = $1
       WHERE id = $2
       RETURNING id, name, condition_type, price, stock, description, image_url`,
      [imageUrl, id]
    );

    if (updated.rows.length === 0) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      product: updated.rows[0],
      message: "Foto produk berhasil diperbarui.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal memperbarui produk.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));

    if (!id || Number.isNaN(id)) {
      return NextResponse.json(
        { error: "ID produk tidak valid." },
        { status: 400 }
      );
    }

    await ensureProductsTable();
    await pool.query("DELETE FROM products WHERE id = $1", [id]);

    return NextResponse.json({ message: "Produk berhasil dihapus." });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menghapus produk.",
      },
      { status: 500 }
    );
  }
}