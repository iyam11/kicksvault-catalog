"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  condition_type: string;
  price: number | string;
  description: string | null;
  image_url?: string | null;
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
  recipient_name?: string;
  city?: string;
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
    id: "Virtual Account",
    label: "Virtual Account",
    detail: "Bayar menggunakan nomor Virtual Account simulasi di bawah ini.",
  },
  {
    id: "Transfer BCA",
    label: "Transfer BCA",
    detail: "Transfer manual ke rekening BCA 1234-567-890 a/n KicksVault ID (simulasi).",
  },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("ALL");
  const [user, setUser] = useState<AuthUser | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<"shipping" | "payment">(
    "shipping"
  );

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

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
        const parsed: AuthUser = JSON.parse(saved);
        setUser(parsed);
        setRecipientName(parsed.name || "");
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
    setCheckoutStep("shipping");
    if (!recipientName && user.name) {
      setRecipientName(user.name);
    }
    setPaymentMethod("QRIS");
    setVaNumber(generateSimVaNumber());
    setSelectedProduct(item);
  }

  function handleSaveShipping(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOrderError(null);
    if (
      !recipientName.trim() ||
      !phone.trim() ||
      !shippingAddress.trim() ||
      !city.trim()
    ) {
      setOrderError(
        "Lengkapi nama penerima, nomor HP, alamat pengiriman, dan kota."
      );
      return;
    }
    setCheckoutStep("payment");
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
          recipient_name: recipientName,
          phone,
          shipping_address: shippingAddress,
          city,
          postal_code: postalCode,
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

  if (selectedProduct && user) {
    return (
      <div className="min-h-screen bg-[#f4f3f1] text-neutral-900 flex flex-col">
        <header className="border-b border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-full border border-neutral-300 bg-white px-3.5 py-1 text-xs font-bold text-neutral-800 transition hover:border-neutral-950"
              >
                &larr; Back
              </button>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#006340] text-xs font-black tracking-tighter text-white">
                  KV
                </span>
                <span className="text-base font-extrabold tracking-tight text-neutral-950">
                  KicksVault <span className="text-[#006340]">Checkout</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <span
                className={`rounded-full px-3 py-1 ${
                  checkoutStep === "shipping"
                    ? "bg-neutral-950 text-white"
                    : "bg-[#006340]/10 text-[#006340]"
                }`}
              >
                1. Shipping
              </span>
              <span className="text-neutral-300">&rarr;</span>
              <span
                className={`rounded-full px-3 py-1 ${
                  checkoutStep === "payment"
                    ? "bg-neutral-950 text-white"
                    : "bg-neutral-200 text-neutral-500"
                }`}
              >
                2. Payment
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12">
          <section className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-6">
            <div>
              <div className="text-center">
                <h2 className="text-xl font-extrabold tracking-tight text-neutral-950">
                  {selectedProduct.name}
                </h2>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <span
                    className={`inline-flex items-center rounded border px-2.5 py-0.5 text-[11px] font-extrabold ${getConditionBadge(
                      selectedProduct.condition_type
                    )}`}
                  >
                    {selectedProduct.condition_type?.toUpperCase() || "BNIB"}{" "}
                    &bull; Verified
                  </span>
                  {selectedProduct.description && (
                    <span className="rounded border border-neutral-200 bg-[#f4f3f1] px-2.5 py-0.5 text-[11px] font-bold text-neutral-700">
                      {selectedProduct.description}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 flex h-64 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-[#f4f3f1] p-4 text-center">
                {selectedProduct.image_url ? (
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div>
                    <span className="block text-[11px] font-extrabold uppercase tracking-widest text-[#006340]">
                      KicksVault Verified Item
                    </span>
                    <span className="mt-2 block text-lg font-black uppercase tracking-wider text-neutral-800">
                      {selectedProduct.name}
                    </span>
                    <span className="mt-1 block text-xs font-medium text-neutral-500">
                      #{String(selectedProduct.id).padStart(3, "0")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-neutral-200 pt-4 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Harga Item</span>
                <span className="font-bold text-neutral-900">
                  {formatRupiah(selectedProduct.price)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Biaya Verifikasi &amp; Handling</span>
                <span className="font-bold text-[#006340]">Gratis</span>
              </div>
              <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                <span className="text-xs font-extrabold uppercase tracking-wide text-neutral-900">
                  Total Pembayaran
                </span>
                <span className="text-lg font-black text-[#006340]">
                  {formatRupiah(selectedProduct.price)}
                </span>
              </div>
            </div>
          </section>

          <section className="lg:col-span-6">
            {checkoutStep === "shipping" ? (
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <h3 className="text-xl font-extrabold tracking-tight text-neutral-950">
                  Shipping
                </h3>
                <p className="mt-1 text-xs text-neutral-500">
                  Masukkan alamat pengiriman lengkap untuk proses pengantaran
                  pesanan kamu.
                </p>

                <form onSubmit={handleSaveShipping} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700">
                      Nama Penerima *
                    </label>
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Nama lengkap penerima"
                      className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-950 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700">
                      Nomor HP / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-950 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700">
                      Negara
                    </label>
                    <input
                      type="text"
                      disabled
                      value="Indonesia"
                      className="mt-1.5 w-full rounded-md border border-neutral-200 bg-[#f4f3f1] px-3.5 py-2.5 text-sm font-medium text-neutral-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700">
                      Alamat Lengkap *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                      className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-950 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700">
                        Kota / Kabupaten *
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Contoh: Tangerang Selatan"
                        className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-950 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700">
                        Kode Pos
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="Contoh: 15314"
                        className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-neutral-950 focus:outline-none"
                      />
                    </div>
                  </div>

                  {orderError && (
                    <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {orderError}
                    </p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full rounded-full bg-neutral-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-neutral-800"
                    >
                      Save Shipping &amp; Lanjut ke Pembayaran
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#006340]">
                      Alamat Pengiriman Tersimpan
                    </span>
                    <p className="mt-1 text-sm font-extrabold text-neutral-950">
                      {recipientName} &bull; {phone}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-600">
                      {shippingAddress}, {city}
                      {postalCode ? ` ${postalCode}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep("shipping")}
                    className="rounded-full border border-neutral-300 px-3 py-1 text-xs font-bold text-neutral-700 hover:border-neutral-950"
                  >
                    Ubah
                  </button>
                </div>

                <div className="mt-5">
                  <h3 className="text-lg font-extrabold tracking-tight text-neutral-950">
                    Metode Pembayaran
                  </h3>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Pilih metode pembayaran untuk menyelesaikan pesanan.
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2">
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
                          className={`rounded-lg border px-3 py-2.5 text-center text-xs font-extrabold transition ${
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

                  <div className="mt-3 rounded-lg border border-neutral-200 bg-[#f4f3f1] p-4 text-xs text-neutral-700">
                    <p className="font-medium text-neutral-600">
                      {activePaymentInfo.detail}
                    </p>

                    {paymentMethod === "QRIS" && (
                      <div className="mt-3 flex flex-col items-center rounded-lg border border-neutral-200 bg-white p-4">
                        {!qrisLoadError ? (
                          <img
                            src={QRIS_IMAGE_SRC}
                            alt="QRIS KicksVault ID"
                            onError={() => setQrisLoadError(true)}
                            className="h-52 w-52 object-contain"
                          />
                        ) : (
                          <p className="py-8 text-center text-xs font-medium text-neutral-500">
                            File{" "}
                            <span className="font-bold text-neutral-800">
                              public/qris-kicksvault.png
                            </span>{" "}
                            belum terbaca.
                          </p>
                        )}
                        <span className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                          Scan QRIS &bull; {formatRupiah(selectedProduct.price)}
                        </span>
                      </div>
                    )}

                    {paymentMethod === "Virtual Account" && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                            Nomor Virtual Account (Simulasi)
                          </span>
                          <span className="mt-0.5 block font-mono text-base font-black tracking-wider text-neutral-950">
                            {vaNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVaNumber(generateSimVaNumber())}
                          className="rounded border border-neutral-300 bg-[#f4f3f1] px-2.5 py-1 text-[11px] font-bold text-neutral-700 hover:border-neutral-950"
                        >
                          No. Baru
                        </button>
                      </div>
                    )}
                  </div>

                  {orderError && (
                    <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {orderError}
                    </p>
                  )}

                  <div className="mt-5 flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={ordering}
                      onClick={() => setCheckoutStep("shipping")}
                      className="rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold text-neutral-700 hover:border-neutral-950 disabled:opacity-60"
                    >
                      &larr; Shipping
                    </button>
                    <button
                      type="button"
                      disabled={ordering}
                      onClick={handleConfirmOrder}
                      className="flex-1 rounded-full bg-[#006340] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#004f33] disabled:opacity-60"
                    >
                      {ordering
                        ? "Menyimpan Pesanan..."
                        : `Konfirmasi & Bayar (${formatRupiah(
                            selectedProduct.price
                          )})`}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    );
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
                Order #{String(lastOrder.id).padStart(4, "0")} tersimpan —{" "}
                {lastOrder.product_name} ({formatRupiah(lastOrder.price)})
              </p>
              <p className="mt-0.5 font-medium">
                Penerima:{" "}
                <span className="font-bold">
                  {lastOrder.recipient_name} ({lastOrder.city})
                </span>{" "}
                &bull; Metode:{" "}
                <span className="font-bold">{lastOrder.payment_method}</span>{" "}
                &bull; Ref/VA:{" "}
                <span className="font-bold">{lastOrder.payment_reference}</span>{" "}
                &bull; Status:{" "}
                <span className="font-bold">{lastOrder.status}</span>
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
              Menampilkan {filteredProducts.length} dari {products.length} item
              tersimpan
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

                  <div className="mt-3 flex h-32 items-center justify-center overflow-hidden rounded-md border border-neutral-100 bg-[#f4f3f1] px-3 text-center">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-full w-full object-contain transition duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-xs font-black uppercase tracking-widest text-neutral-400 group-hover:text-neutral-700 transition">
                        {item.name}
                      </span>
                    )}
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
    </div>
  );
}