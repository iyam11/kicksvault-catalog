"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  condition_type: string;
  price: number | string;
  description: string | null;
  created_at?: string;
};

const CONDITION_OPTIONS = [
  { value: "BNIB", label: "BNIB (Brand New In Box)" },
  { value: "New", label: "New (No Box / With Tag)" },
  { value: "Second", label: "Second (Pre-loved)" },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [conditionType, setConditionType] = useState("BNIB");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("ALL");

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function fetchProducts() {
    try {
      setLoading(true);
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch {
      // ignore initial fetch error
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

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchesCondition =
        selectedFilter === "ALL" ||
        item.condition_type?.toUpperCase() === selectedFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q);
      return matchesCondition && matchesQuery;
    });
  }, [products, selectedFilter, searchQuery]);

  function formatRupiah(value: number | string) {
    const num = Number(value);
    if (Number.isNaN(num)) return "Rp 0";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  }

  function getConditionBadge(condition: string) {
    const upper = (condition || "BNIB").toUpperCase();
    if (upper === "BNIB") {
      return "border-[#006340]/30 bg-[#006340]/10 text-[#006340]";
    }
    if (upper === "NEW") {
      return "border-neutral-900/20 bg-neutral-900 text-white";
    }
    return "border-amber-600/30 bg-amber-50 text-amber-800";
  }

  return (
    <div className="min-h-screen bg-[#f4f3f1] text-neutral-900 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#006340] text-sm font-black tracking-tighter text-white">
                KV
              </span>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-neutral-950 leading-none">
                  KicksVault <span className="text-[#006340]">ID</span>
                </h1>
                <p className="text-[11px] font-medium text-neutral-500">
                  Verified Sneaker &amp; Streetwear Catalog
                </p>
              </div>
            </div>

            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="sm:hidden inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-neutral-900"
            >
              <span className="h-2 w-2 rounded-full bg-[#006340]" />
              DB Status
            </a>
          </div>

          <div className="flex-1 max-w-xl">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari sepatu berdasarkan model, colorway, atau ukuran..."
              className="w-full rounded-md border border-neutral-300 bg-[#f4f3f1] px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 transition hover:border-neutral-950"
            >
              <span className="h-2 w-2 rounded-full bg-[#006340]" />
              System Health
            </a>
          </div>
        </div>

        <div className="border-t border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-6 overflow-x-auto">
            <div className="flex items-center gap-2">
              {[
                { key: "ALL", label: "Semua Koleksi" },
                { key: "BNIB", label: "BNIB" },
                { key: "NEW", label: "New" },
                { key: "SECOND", label: "Second / Pre-loved" },
              ].map((tab) => {
                const active = selectedFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedFilter(tab.key)}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1 text-xs font-bold transition ${
                      active
                        ? "bg-neutral-950 text-white"
                        : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline text-xs font-semibold text-neutral-500">
              PostgreSQL Cloud Catalog &bull; Live Sync
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="lg:col-span-4">
            <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-xs">
              <div className="border-b border-neutral-200 pb-3.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#006340]">
                  Listing Baru
                </span>
                <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-neutral-950">
                  Tambah Produk Sepatu
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Input item baru ke katalog PostgreSQL secara real-time.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                    Nama Sepatu
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Air Jordan 1 Low Bred Toe"
                    className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                    Kondisi
                  </label>
                  <select
                    value={conditionType}
                    onChange={(e) => setConditionType(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-900 focus:border-[#006340] focus:outline-none"
                  >
                    {CONDITION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                    Harga Jual / Ask (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Contoh: 1850000"
                    className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                    Ukuran &amp; Kelengkapan
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Contoh: Size 43 EUR / 9.5 US, OG Box lengkap, double box."
                    className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                  />
                </div>

                {message && (
                  <div
                    className={`rounded-md border px-3.5 py-2.5 text-xs font-medium ${
                      message.type === "success"
                        ? "border-[#006340]/30 bg-[#006340]/10 text-[#006340]"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {message.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-[#006340] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#004f33] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Menyimpan ke Vault..." : "Simpan ke Katalog"}
                </button>
              </form>
            </div>
          </section>

          <section className="lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-neutral-950">
                  Katalog Sepatu Tersedia
                </h2>
                <p className="text-xs text-neutral-500">
                  Menampilkan {filteredProducts.length} dari {products.length} item tersimpan
                </p>
              </div>
              <span className="rounded bg-[#f4f3f1] px-2.5 py-1 text-xs font-bold text-neutral-700">
                100% Verified Listing
              </span>
            </div>

            {loading ? (
              <div className="rounded-lg border border-neutral-200 bg-white p-12 text-center text-sm font-medium text-neutral-500">
                Memuat katalog sepatu dari database...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-lg border border-neutral-200 bg-white p-12 text-center">
                <p className="text-sm font-bold text-neutral-800">
                  Belum ada sepatu yang cocok
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Tambahkan produk lewat formulir di sebelah kiri atau ubah filter pencarian.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((item) => (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between rounded-lg border border-neutral-200 bg-white p-4 transition hover:border-neutral-900 hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-extrabold tracking-wide ${getConditionBadge(
                            item.condition_type
                          )}`}
                        >
                          {item.condition_type?.toUpperCase() || "BNIB"}
                        </span>
                        <span className="text-[11px] font-semibold text-neutral-400">
                          #{String(item.id).padStart(3, "0")}
                        </span>
                      </div>

                      <div className="mt-3 flex h-24 items-center justify-center rounded-md border border-neutral-100 bg-[#f4f3f1] px-3 text-center">
                        <span className="text-xs font-black uppercase tracking-widest text-neutral-400 group-hover:text-neutral-700 transition">
                          {item.name}
                        </span>
                      </div>

                      <h3 className="mt-3 text-sm font-extrabold text-neutral-950 line-clamp-2">
                        {item.name}
                      </h3>

                      {item.description && (
                        <p className="mt-1 text-xs text-neutral-500 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 border-t border-neutral-100 pt-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                        Lowest Ask / Harga
                      </span>
                      <span className="mt-0.5 block text-base font-black text-[#006340]">
                        {formatRupiah(item.price)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}