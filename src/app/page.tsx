"use client";

import React, { useEffect, useState } from "react";

type ConditionType = "BNIB" | "New" | "Second";

interface Product {
  id: number;
  name: string;
  condition_type: ConditionType;
  price: number;
  description: string;
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getBadgeStyle(condition: ConditionType) {
  switch (condition) {
    case "BNIB":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "New":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Second":
    default:
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [conditionType, setConditionType] = useState<ConditionType>("BNIB");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat produk");
      setProducts(data.products ?? []);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          condition_type: conditionType,
          price: Number(price),
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan produk");

      setName("");
      setConditionType("BNIB");
      setPrice("");
      setDescription("");
      setMessage({
        type: "success",
        text: "Produk sepatu berhasil disimpan ke database Postgres.",
      });
      await fetchProducts();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-6 py-6">
          <p className="text-xs font-semibold tracking-widest uppercase text-neutral-500">
            Katalog Produk UMKM • BNIB, New &amp; Second
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            KicksVault ID
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Jual beli sepatu pilihan kondisi BNIB, New, dan Second.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <section className="md:col-span-5">
            <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-semibold">Tambah produk</h2>
              <p className="mt-1 text-xs text-neutral-500">
                Data disimpan ke database Postgres.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium">
                    Nama produk
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Adidas Samba OG White Black"
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="condition" className="block text-sm font-medium">
                    Kondisi
                  </label>
                  <select
                    id="condition"
                    value={conditionType}
                    onChange={(e) =>
                      setConditionType(e.target.value as ConditionType)
                    }
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                  >
                    <option value="BNIB">BNIB (Brand New In Box)</option>
                    <option value="New">New (Baru / Tanpa Box)</option>
                    <option value="Second">Second (Pre-loved)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="price" className="block text-sm font-medium">
                    Harga (Rp)
                  </label>
                  <input
                    id="price"
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Contoh: 1350000"
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="description"
                    className="block text-sm font-medium"
                  >
                    Deskripsi
                  </label>
                  <textarea
                    id="description"
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Contoh: Size 42.5 EUR, box lengkap, kondisi 100% baru."
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                  />
                </div>

                {message && (
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                      message.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {message.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan produk"}
                </button>
              </form>
            </div>
          </section>

          <section className="md:col-span-7">
            <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                <h2 className="text-lg font-semibold">Daftar produk</h2>
                <span className="text-xs font-medium text-neutral-500">
                  {products.length} produk
                </span>
              </div>

              {loading ? (
                <p className="py-10 text-center text-sm text-neutral-500">
                  Memuat katalog sepatu...
                </p>
              ) : products.length === 0 ? (
                <p className="py-10 text-center text-sm text-neutral-500">
                  Belum ada produk. Tambahkan sepatu pertama di formulir kiri.
                </p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {products.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-start"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-neutral-900">
                            {item.name}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeStyle(
                              item.condition_type
                            )}`}
                          >
                            {item.condition_type}
                          </span>
                        </div>
                        <p className="text-sm text-neutral-600">
                          {item.description}
                        </p>
                      </div>
                      <div className="shrink-0 text-sm font-bold text-neutral-900 sm:text-right">
                        {formatRupiah(item.price)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t bg-white">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-2 px-6 py-4 text-xs text-neutral-500 sm:flex-row">
          <span>
            Dibuat oleh Muhammad Ilham Ardiansyah, NIM 241011701433
          </span>
          <span>Tugas Cloud Computing, di-deploy di Vercel</span>
        </div>
      </footer>
    </div>
  );
}