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

type AuthUser = {
  id: number;
  name: string;
  email: string;
  role?: string;
};

type CreatedOrder = {
  id: number;
  product_name: string;
  price: number | string;
  payment_method: string;
  payment_reference: string;
  status: string;
};

const SESSION_KEY = "kv_customer_user";
const QRIS_IMAGE_SRC = "/qris-kicksvault.png";

const PAYMENT_OPTIONS = [
  {
    id: "QRIS",
    label: "QRIS",
    detail: "Scan QRIS resmi KicksVault ID menggunakan aplikasi bank atau e-wallet.",
  },
  {
    id: "Transfer BCA",
    label: "Transfer BCA",
    detail: "Transfer manual ke rekening BCA 1234-567-890 a/n KicksVault ID (simulasi).",
  },
  {
    id: "Virtual Account",
    label: "Virtual Account",
    detail: "Bayar menggunakan nomor Virtual Account simulasi di bawah ini.",
  },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("ALL");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [vaNumber, setVaNumber] = useState("");
  const [qrisLoadError, setQrisLoadError] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<CreatedOrder | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved));
      }
    } catch {
      // ignore invalid session
    }
  }, []);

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

  function generateSimVaNumber() {
    const suffix = Math.floor(100000000 + Math.random() * 900000000);
    return `88080${suffix}`;
  }

  function handleBuy(item: Product) {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    setOrderError(null);
    setQrisLoadError(false);
    setPaymentMethod("QRIS");
    setVaNumber(generateSimVaNumber());
    setSelectedProduct(item);
  }

  async function handleConfirmOrder() {
    if (!user || !selectedProduct) return;
    setOrdering(true);
    setOrderError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: selectedProduct.id,
          product_name: selectedProduct.name,
          condition_type: selectedProduct.condition_type || "BNIB",
          price: Number(selectedProduct.price),
          customer_name: user.name,
          customer_email: user.email,
          payment_method: paymentMethod,
          payment_reference:
            paymentMethod === "Virtual Account" ? vaNumber : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses pesanan.");
      }

      setLastOrder(data.order);
      setSelectedProduct(null);
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat checkout."
      );
    } finally {
      setOrdering(false);
    }
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage error
    }
    setUser(null);
    setSelectedProduct(null);
    setLastOrder(null);
  }

  const activePaymentInfo =
    PAYMENT_OPTIONS.find((opt) => opt.id === paymentMethod) || PAYMENT_OPTIONS[0];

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

            <div className="flex items-center gap-2 sm:hidden">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full bg-neutral-950 px-3 py-1 text-xs font-bold text-white"
                >
                  Log Out
                </button>
              ) : (
                <a
                  href="/login"
                  className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-bold text-neutral-900 hover:border-neutral-950"
                >
                  Sign In | Sign Up
                </a>
              )}
            </div>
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

          <div className="hidden sm:flex items-center gap-2.5">
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 transition hover:border-neutral-950"
            >
              <span className="h-2 w-2 rounded-full bg-[#006340]" />
              System Health
            </a>
            {user ? (
              <>
                <span className="text-xs font-semibold text-neutral-700">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-neutral-800"
                >
                  Log Out
                </button>
              </>
            ) : (
              <a
                href="/login"
                className="inline-flex items-center rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-xs font-bold text-neutral-900 transition hover:border-neutral-950"
              >
                Sign In | Sign Up
              </a>
            )}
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
        {lastOrder && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-[#006340]/30 bg-[#006340]/10 px-4 py-3 text-xs text-[#006340]">
            <div>
              <p className="font-extrabold">
                Order #{String(lastOrder.id).padStart(4, "0")} tersimpan ke database — {lastOrder.product_name} ({formatRupiah(lastOrder.price)})
              </p>
              <p className="mt-0.5 font-medium">
                Metode: <span className="font-bold">{lastOrder.payment_method}</span> &bull; Ref/VA: <span className="font-bold">{lastOrder.payment_reference}</span> &bull; Status: <span className="font-bold">{lastOrder.status}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLastOrder(null)}
              className="text-xs font-bold underline whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        )}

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
              Ubah filter kondisi atau kata kunci pencarian katalog.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

                <div className="mt-4 flex items-end justify-between gap-2 border-t border-neutral-100 pt-3">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                      Lowest Ask / Harga
                    </span>
                    <span className="mt-0.5 block text-base font-black text-[#006340]">
                      {formatRupiah(item.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBuy(item)}
                    className="rounded-md bg-[#006340] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#004f33]"
                  >
                    Beli
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {selectedProduct && user && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-neutral-950/50 px-4 py-6 overflow-y-auto">
          <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-3.5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#006340]">
                  Checkout &amp; Pembayaran
                </span>
                <h3 className="mt-0.5 text-lg font-extrabold text-neutral-950">
                  {selectedProduct.name}
                </h3>
              </div>
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-extrabold ${getConditionBadge(
                  selectedProduct.condition_type
                )}`}
              >
                {selectedProduct.condition_type?.toUpperCase() || "BNIB"}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-neutral-500">Pembeli</span>
                <span className="font-bold text-neutral-900">
                  {user.name} ({user.email})
                </span>
              </div>

              {selectedProduct.description && (
                <div className="flex justify-between gap-4">
                  <span className="font-semibold text-neutral-500">Detail</span>
                  <span className="text-right font-medium text-neutral-700">
                    {selectedProduct.description}
                  </span>
                </div>
              )}

              <div>
                <label className="block font-bold uppercase tracking-wide text-neutral-700">
                  Metode Pembayaran
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(opt.id);
                          if (opt.id === "Virtual Account" && !vaNumber) {
                            setVaNumber(generateSimVaNumber());
                          }
                        }}
                        className={`rounded-md border px-2.5 py-2 text-center text-[11px] font-extrabold transition ${
                          active
                            ? "border-[#006340] bg-[#006340]/10 text-[#006340]"
                            : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 rounded-md border border-neutral-200 bg-[#f4f3f1] p-3 text-[11px] text-neutral-700">
                  <p className="font-medium text-neutral-600">
                    {activePaymentInfo.detail}
                  </p>

                  {paymentMethod === "QRIS" && (
                    <div className="mt-2.5 flex flex-col items-center rounded-md border border-neutral-200 bg-white p-3">
                      {!qrisLoadError ? (
                        <img
                          src={QRIS_IMAGE_SRC}
                          alt="QRIS KicksVault ID"
                          onError={() => setQrisLoadError(true)}
                          className="h-44 w-44 object-contain"
                        />
                      ) : (
                        <p className="py-6 text-center text-[11px] font-medium text-neutral-500">
                          Letakkan file QRIS aslimu di{" "}
                          <span className="font-bold text-neutral-800">
                            public/qris-kicksvault.png
                          </span>{" "}
                          agar tampil otomatis di sini.
                        </p>
                      )}
                      <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        Scan QRIS &bull; Nominal {formatRupiah(selectedProduct.price)}
                      </span>
                    </div>
                  )}

                  {paymentMethod === "Virtual Account" && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2.5">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                          Nomor Virtual Account (Simulasi)
                        </span>
                        <span className="mt-0.5 block font-mono text-sm font-black tracking-wider text-neutral-950">
                          {vaNumber}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVaNumber(generateSimVaNumber())}
                        className="rounded border border-neutral-300 bg-[#f4f3f1] px-2.5 py-1 text-[10px] font-bold text-neutral-700 hover:border-neutral-950"
                      >
                        No. Baru
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                <span className="font-bold uppercase tracking-wide text-neutral-600">
                  Total Pembayaran
                </span>
                <span className="text-base font-black text-[#006340]">
                  {formatRupiah(selectedProduct.price)}
                </span>
              </div>

              {orderError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {orderError}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={ordering}
                onClick={() => setSelectedProduct(null)}
                className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 transition hover:border-neutral-950 disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={ordering}
                onClick={handleConfirmOrder}
                className="rounded-md bg-[#006340] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#004f33] disabled:opacity-60"
              >
                {ordering ? "Memproses..." : `Bayar via ${paymentMethod}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}