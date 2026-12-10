import { NextResponse } from "next/server";
import { ensureProductsTable, pool } from "@/lib/db";

const ALLOWED_CONDITIONS = ["BNIB", "New", "Second"] as const;

export async function GET() {
  try {
    await ensureProductsTable();
    const result = await pool.query(
      `SELECT id, name, condition_type, price, description, created_at
       FROM products
       ORDER BY id DESC`
    );
    return NextResponse.json({ products: result.rows });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar sepatu dari database" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const rawCondition = String(body.condition_type ?? "BNIB").trim();
    const conditionType = ALLOWED_CONDITIONS.includes(
      rawCondition as (typeof ALLOWED_CONDITIONS)[number]
    )
      ? rawCondition
      : "BNIB";
    const price = Number(body.price);
    const description = String(body.description ?? "").trim();

    if (!name || Number.isNaN(price) || price < 0 || !description) {
      return NextResponse.json(
        { error: "Nama sepatu, kondisi, harga valid, dan deskripsi wajib diisi" },
        { status: 400 }
      );
    }

    await ensureProductsTable();
    const inserted = await pool.query(
      `INSERT INTO products (name, condition_type, price, description)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, condition_type, price, description, created_at`,
      [name, conditionType, Math.round(price), description]
    );

    return NextResponse.json({ product: inserted.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan sepatu ke database", detail: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}