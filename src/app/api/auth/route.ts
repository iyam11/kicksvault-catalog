import { NextResponse } from "next/server";
import crypto from "crypto";
import { pool } from "@/lib/db";

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

async function ensureUsersTable() {
  if (!connectionString) {
    throw new Error("Missing DATABASE_URL or POSTGRES_URL environment variable");
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(160) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body.action || "").toLowerCase();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const name = String(body.name || "").trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    await ensureUsersTable();

    if (action === "register") {
      if (!name) {
        return NextResponse.json(
          { error: "Nama lengkap wajib diisi saat pendaftaran." },
          { status: 400 }
        );
      }

      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password minimal 6 karakter." },
          { status: 400 }
        );
      }

      const existing = await pool.query(
        "SELECT id FROM users WHERE email = $1 LIMIT 1",
        [email]
      );
      if (existing.rows.length > 0) {
        return NextResponse.json(
          { error: "Email sudah terdaftar. Silakan Log In." },
          { status: 409 }
        );
      }

      const inserted = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [name, email, hashPassword(password)]
      );

      return NextResponse.json({
        user: inserted.rows[0],
        message: "Akun berhasil dibuat.",
      });
    }

    if (action === "login") {
      const found = await pool.query(
        "SELECT id, name, email, password_hash FROM users WHERE email = $1 LIMIT 1",
        [email]
      );

      if (found.rows.length === 0) {
        return NextResponse.json(
          { error: "Email atau password salah." },
          { status: 401 }
        );
      }

      const userRow = found.rows[0];
      if (userRow.password_hash !== hashPassword(password)) {
        return NextResponse.json(
          { error: "Email atau password salah." },
          { status: 401 }
        );
      }

      return NextResponse.json({
        user: {
          id: userRow.id,
          name: userRow.name,
          email: userRow.email,
        },
        message: "Login berhasil.",
      });
    }

    return NextResponse.json(
      { error: "Aksi tidak valid." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan pada server autentikasi.",
      },
      { status: 500 }
    );
  }
}