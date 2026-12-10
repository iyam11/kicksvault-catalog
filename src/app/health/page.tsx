import React, { Suspense } from "react";
import { ensureProductsTable, pool } from "@/lib/db";

async function HealthStatusCard() {
  let dbStatus = "CONNECTED";
  let totalProducts = 0;
  let errorDetail = "";

  try {
    await pool.query("SELECT 1");
    await ensureProductsTable();
    const countResult = await pool.query(
      "SELECT COUNT(*)::int AS total FROM products"
    );
    totalProducts = countResult.rows[0]?.total ?? 0;
  } catch (err) {
    dbStatus = "DISCONNECTED";
    errorDetail = err instanceof Error ? err.message : "Database error";
  }

  return (
    <div className="mt-6 space-y-3 rounded-xl border border-neutral-200 bg-white p-5 text-sm shadow-xs">
      <div>
        <strong>Status Aplikasi:</strong> OK
      </div>
      <div>
        <strong>Koneksi Database Postgres:</strong>{" "}
        <span
          className={
            dbStatus === "CONNECTED"
              ? "font-semibold text-emerald-600"
              : "font-semibold text-red-600"
          }
        >
          {dbStatus}
        </span>
      </div>
      <div>
        <strong>Jumlah Sepatu Tersimpan:</strong> {totalProducts}
      </div>
      {errorDetail && (
        <div className="rounded bg-red-50 p-2 text-xs text-red-700">
          Error: {errorDetail}
        </div>
      )}
    </div>
  );
}

export default function HealthPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-12 font-sans text-neutral-900">
      <h1 className="text-2xl font-bold">Health Check (/health)</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Muhammad Ilham Ardiansyah — NIM 241011701433
      </p>

      <Suspense
        fallback={
          <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
            Memeriksa status database...
          </div>
        }
      >
        <HealthStatusCard />
      </Suspense>
    </main>
  );
}