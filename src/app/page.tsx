"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  condition_type: string;
  price: number | string;
  stock?: number | null;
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
const HERO_BANNER_SRC = "/adidas-banner.jpg";

const PAYMENT_OPTIONS = [
  {
    id: "QRIS",
    label: "QRIS",
    detail:
      "Scan QRIS resmi KicksVault ID menggunakan aplikasi bank atau e-wallet.",
  },
  {
    id: "Virtual Account",
    label: "Virtual Account",
    detail: "Bayar menggunakan nomor Virtual Account simulasi di bawah ini.",
  },
  {
    id: "Transfer BCA",
    label: "Transfer BCA",
    detail:
      "Transfer manual ke rekening BCA 1234-567-890 a/n KicksVault ID (simulasi).",
  },
];

const BRAND_SHOWCASE = [
  {
    brand: "Nike",
    title: "Nike",
    subtitle: "P-6000, Vomero & Dunk",
    gradient: "from-zinc-900 via-zinc-800 to-neutral-950",
    bannerImage: "/brand-nike.jpg",
  },
  {
    brand: "Adidas",
    title: "Adidas",
    subtitle: "Samba, Gazelle & Adizero",
    gradient: "from-slate-900 via-blue-950 to-zinc-950",
    bannerImage: "/brand-adidas.jpg",
  },
  {
    brand: "Puma",
    title: "Puma",
    subtitle: "Speedcat & LaMelo MB.04",
    gradient: "from-stone-900 via-amber-950/60 to-zinc-950",
    bannerImage: "/brand-puma.jpg",
  },
  {
    brand: "Salomon",
    title: "Salomon",
    subtitle: "XT-6 & Trail Performance",
    gradient: "from-red-950/80 via-zinc-900 to-neutral-950",
    bannerImage: "/brand-salomon.jpg",
  },
];

const FOOTER_LANGUAGES = [
  "Bahasa Indonesia",
  "English (ID)",
  "English (US)",
  "English (UK)",
  "日本語",
  "한국어",
  "中文 (简体)",
  "中文 (繁體)",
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
  const [bannerLoadError, setBannerLoadError] = useState(false);
  const [brandImgErrors, setBrandImgErrors] = useState<Record<string, boolean>>(
    {}
  );
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<CreatedOrder | null>(null);
  const [activeLocaleLabel, setActiveLocaleLabel] = useState("Bahasa Indonesia");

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

  function getStockCount(item: Product) {
    if (item.stock === null || item.stock === undefined) return 1;
    const parsed = Number(item.stock);
    return Number.isNaN(parsed) ? 1 : Math.max(0, parsed);
  }

  function getConditionBadge(condition: string) {
    const upper = (condition || "BNIB").toUpperCase();
    if (upper === "BNIB") {
      return "border-[#ccff00]/40 bg-[#ccff00]/15 text-[#ccff00]";
    }
    if (upper === "NEW") {
      return "border-[#007bff]/50 bg-[#007bff]/20 text-[#66b0ff]";
    }
    return "border-amber-400/40 bg-amber-400/15 text-amber-300";
  }

  function generateSimVaNumber() {
    const suffix = Math.floor(100000000 + Math.random() * 900000000);
    return `88080${suffix}`;
  }

  function handleBuy(item: Product) {
    if (getStockCount(item) <= 0) return;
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
      await fetchProducts();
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

  function handleQuickSearch(keyword: string) {
    setSelectedFilter("ALL");
    setSearchQuery(keyword);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const activePaymentInfo =
    PAYMENT_OPTIONS.find((opt) => opt.id === paymentMethod) || PAYMENT_OPTIONS[0];

  if (selectedProduct && user) {
    const currentStock = getStockCount(selectedProduct);
    return (
      <div className="min-h-screen bg-[#0e0f12] text-zinc-100 flex flex-col">
        <header className="border-b border-zinc-800 bg-[#16181d]">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-full border border-zinc-700 bg-[#1f232b] px-3.5 py-1 text-xs font-bold text-zinc-200 transition hover:border-[#007bff] hover:text-white"
              >
                &larr; Back
              </button>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#007bff] text-xs font-black tracking-tighter text-white">
                  KV
                </span>
                <span className="text-base font-extrabold tracking-tight text-white">
                  KicksVault <span className="text-[#ccff00]">Checkout</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <span
                className={`rounded-full px-3 py-1 ${
                  checkoutStep === "shipping"
                    ? "bg-[#007bff] text-white"
                    : "bg-[#ccff00]/15 text-[#ccff00]"
                }`}
              >
                1. Shipping
              </span>
              <span className="text-zinc-600">&rarr;</span>
              <span
                className={`rounded-full px-3 py-1 ${
                  checkoutStep === "payment"
                    ? "bg-[#007bff] text-white"
                    : "bg-zinc-800 text-zinc-500"
                }`}
              >
                2. Payment
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12">
          <section className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#16181d] p-6">
            <div>
              <div className="text-center">
                <h2 className="text-xl font-extrabold tracking-tight text-white">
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
                  <span className="rounded border border-zinc-700 bg-[#1f232b] px-2.5 py-0.5 text-[11px] font-bold text-[#ccff00]">
                    Stok: {currentStock}
                  </span>
                  {selectedProduct.description && (
                    <span className="rounded border border-zinc-700 bg-[#1f232b] px-2.5 py-0.5 text-[11px] font-bold text-zinc-300">
                      {selectedProduct.description}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 flex h-64 items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-[#0e0f12] p-4 text-center">
                {selectedProduct.image_url ? (
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div>
                    <span className="block text-[11px] font-extrabold uppercase tracking-widest text-[#ccff00]">
                      KicksVault Verified Item
                    </span>
                    <span className="mt-2 block text-lg font-black uppercase tracking-wider text-zinc-200">
                      {selectedProduct.name}
                    </span>
                    <span className="mt-1 block text-xs font-medium text-zinc-500">
                      #{String(selectedProduct.id).padStart(3, "0")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-zinc-800 pt-4 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Harga Item</span>
                <span className="font-bold text-zinc-100">
                  {formatRupiah(selectedProduct.price)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Biaya Verifikasi &amp; Handling</span>
                <span className="font-bold text-[#ccff00]">Gratis</span>
              </div>
              <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
                <span className="text-xs font-extrabold uppercase tracking-wide text-zinc-200">
                  Total Pembayaran
                </span>
                <span className="text-lg font-black text-[#ccff00]">
                  {formatRupiah(selectedProduct.price)}
                </span>
              </div>
            </div>
          </section>

          <section className="lg:col-span-6">
            {checkoutStep === "shipping" ? (
              <div className="rounded-xl border border-zinc-800 bg-[#16181d] p-6">
                <h3 className="text-xl font-extrabold tracking-tight text-white">
                  Shipping
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Masukkan alamat pengiriman lengkap untuk proses pengantaran
                  pesanan kamu.
                </p>

                <form onSubmit={handleSaveShipping} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-300">
                      Nama Penerima *
                    </label>
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Nama lengkap penerima"
                      className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300">
                      Nomor HP / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300">
                      Negara
                    </label>
                    <input
                      type="text"
                      disabled
                      value="Indonesia"
                      className="mt-1.5 w-full rounded-md border border-zinc-800 bg-[#1f232b] px-3.5 py-2.5 text-sm font-medium text-zinc-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300">
                      Alamat Lengkap *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                      className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-zinc-300">
                        Kota / Kabupaten *
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Contoh: Tangerang Selatan"
                        className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-300">
                        Kode Pos
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="Contoh: 15314"
                        className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
                      />
                    </div>
                  </div>

                  {orderError && (
                    <p className="rounded-md border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-300">
                      {orderError}
                    </p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full rounded-full bg-[#007bff] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0062cc]"
                    >
                      Save Shipping &amp; Lanjut ke Pembayaran
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="rounded-xl border border-zinc-800 bg-[#16181d] p-6">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#ccff00]">
                      Alamat Pengiriman Tersimpan
                    </span>
                    <p className="mt-1 text-sm font-extrabold text-white">
                      {recipientName} &bull; {phone}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {shippingAddress}, {city}
                      {postalCode ? ` ${postalCode}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep("shipping")}
                    className="rounded-full border border-zinc-700 bg-[#1f232b] px-3 py-1 text-xs font-bold text-zinc-200 hover:border-[#007bff]"
                  >
                    Ubah
                  </button>
                </div>

                <div className="mt-5">
                  <h3 className="text-lg font-extrabold tracking-tight text-white">
                    Metode Pembayaran
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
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
                              ? "border-[#007bff] bg-[#007bff]/20 text-white"
                              : "border-zinc-700 bg-[#0e0f12] text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 rounded-lg border border-zinc-800 bg-[#0e0f12] p-4 text-xs text-zinc-300">
                    <p className="font-medium text-zinc-400">
                      {activePaymentInfo.detail}
                    </p>

                    {paymentMethod === "QRIS" && (
                      <div className="mt-3 flex flex-col items-center rounded-lg border border-zinc-800 bg-white p-4">
                        {!qrisLoadError ? (
                          <img
                            src={QRIS_IMAGE_SRC}
                            alt="QRIS KicksVault ID"
                            onError={() => setQrisLoadError(true)}
                            className="h-52 w-52 object-contain"
                          />
                        ) : (
                          <p className="py-8 text-center text-xs font-medium text-zinc-600">
                            File{" "}
                            <span className="font-bold text-zinc-900">
                              public/qris-kicksvault.png
                            </span>{" "}
                            belum terbaca.
                          </p>
                        )}
                        <span className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                          Scan QRIS &bull; {formatRupiah(selectedProduct.price)}
                        </span>
                      </div>
                    )}

                    {paymentMethod === "Virtual Account" && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-[#16181d] px-3.5 py-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                            Nomor Virtual Account (Simulasi)
                          </span>
                          <span className="mt-0.5 block font-mono text-base font-black tracking-wider text-[#ccff00]">
                            {vaNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVaNumber(generateSimVaNumber())}
                          className="rounded border border-zinc-700 bg-[#1f232b] px-2.5 py-1 text-[11px] font-bold text-zinc-200 hover:border-[#007bff]"
                        >
                          No. Baru
                        </button>
                      </div>
                    )}
                  </div>

                  {orderError && (
                    <p className="mt-3 rounded-md border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-300">
                      {orderError}
                    </p>
                  )}

                  <div className="mt-5 flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={ordering}
                      onClick={() => setCheckoutStep("shipping")}
                      className="rounded-full border border-zinc-700 bg-[#1f232b] px-4 py-2.5 text-xs font-bold text-zinc-200 hover:border-zinc-500 disabled:opacity-60"
                    >
                      &larr; Shipping
                    </button>
                    <button
                      type="button"
                      disabled={ordering || currentStock <= 0}
                      onClick={handleConfirmOrder}
                      className="flex-1 rounded-full bg-[#007bff] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0062cc] disabled:opacity-60"
                    >
                      {ordering
                        ? "Menyimpan Pesanan..."
                        : currentStock <= 0
                        ? "Stok Habis"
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
    <div className="min-h-screen bg-[#0e0f12] text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-[#16181d]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#007bff] text-sm font-black tracking-tighter text-white">
                KV
              </span>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
                  KicksVault <span className="text-[#ccff00]">ID</span>
                </h1>
                <p className="text-[11px] font-medium text-zinc-400">
                  Verified Sneaker &amp; Streetwear Catalog
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:hidden">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full bg-[#007bff] px-3 py-1 text-xs font-bold text-white"
                >
                  Log Out
                </button>
              ) : (
                <a
                  href="/login"
                  className="rounded-full border border-zinc-700 bg-[#1f232b] px-3 py-1 text-xs font-bold text-zinc-100 hover:border-[#007bff]"
                >
                  Sign In | Sign Up
                </a>
              )}
            </div>
          </div>

          <div className="relative flex-1 max-w-xl">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari sepatu berdasarkan model, colorway, atau ukuran..."
              className="w-full rounded-md border border-zinc-700 bg-[#0e0f12] py-2 pl-3.5 pr-9 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300 transition hover:bg-[#007bff] hover:text-white"
              >
                &times;
              </button>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2.5">
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-[#1f232b] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500"
            >
              <span className="h-2 w-2 rounded-full bg-[#ccff00]" />
              System Health
            </a>
            {user ? (
              <>
                <span className="text-xs font-semibold text-zinc-300">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center rounded-full bg-[#007bff] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#0062cc]"
                >
                  Log Out
                </button>
              </>
            ) : (
              <a
                href="/login"
                className="inline-flex items-center rounded-full border border-zinc-700 bg-[#1f232b] px-4 py-1.5 text-xs font-bold text-zinc-100 transition hover:border-[#007bff]"
              >
                Sign In | Sign Up
              </a>
            )}
          </div>
        </div>

        <div className="border-t border-zinc-800 bg-[#16181d]">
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
                        ? "bg-[#007bff] text-white"
                        : "text-zinc-400 hover:bg-[#1f232b] hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline text-xs font-semibold text-zinc-400">
              PostgreSQL Cloud Catalog &bull; Live Sync
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">
        {lastOrder && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-[#ccff00]/40 bg-[#ccff00]/10 px-4 py-3 text-xs text-[#ccff00]">
            <div>
              <p className="font-extrabold">
                Order #{String(lastOrder.id).padStart(4, "0")} tersimpan —{" "}
                {lastOrder.product_name} ({formatRupiah(lastOrder.price)})
              </p>
              <p className="mt-0.5 font-medium text-zinc-200">
                Penerima:{" "}
                <span className="font-bold text-white">
                  {lastOrder.recipient_name} ({lastOrder.city})
                </span>{" "}
                &bull; Metode:{" "}
                <span className="font-bold text-white">
                  {lastOrder.payment_method}
                </span>{" "}
                &bull; Ref/VA:{" "}
                <span className="font-bold text-[#ccff00]">
                  {lastOrder.payment_reference}
                </span>{" "}
                &bull; Status:{" "}
                <span className="font-bold text-white">
                  {lastOrder.status}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLastOrder(null)}
              className="text-xs font-bold underline whitespace-nowrap text-zinc-200"
            >
              Tutup
            </button>
          </div>
        )}

        <section className="mb-4 overflow-hidden rounded-xl border border-zinc-800 bg-[#16181d]">
          <div className="relative h-40 w-full sm:h-52 md:h-60">
            {!bannerLoadError ? (
              <img
                src={HERO_BANNER_SRC}
                alt="Adidas Originals Featured Banner"
                onError={() => setBannerLoadError(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#0e0f12] px-4 text-center">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#ccff00]">
                  Featured Spotlight
                </span>
                <p className="mt-1 text-xl font-black tracking-tight text-white">
                  ADIDAS ORIGINALS
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Simpan gambar ke{" "}
                  <span className="font-mono text-zinc-200">
                    public/adidas-banner.jpg
                  </span>{" "}
                  untuk menampilkan banner penuh.
                </p>
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0f12]/80 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
              <div>
                <span className="inline-block rounded bg-[#007bff] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  Featured Spotlight
                </span>
                <p className="mt-1 text-sm font-black tracking-tight text-white sm:text-lg">
                  adidas Originals &bull; Verified Pairs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery("Adidas")}
                className="rounded-full bg-[#ccff00] px-3.5 py-1.5 text-xs font-black text-zinc-950 transition hover:bg-[#d9ff33]"
              >
                Cari Adidas
              </button>
            </div>
          </div>
        </section>

        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-2.5">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-base font-black tracking-tight text-white">
              {selectedFilter === "ALL"
                ? "Trending Pairs"
                : selectedFilter === "BNIB"
                ? "BNIB Drops"
                : selectedFilter === "NEW"
                ? "New Arrivals"
                : "Second / Pre-Loved Vault"}
            </h2>
            <span className="text-xs font-medium text-zinc-400">
              {filteredProducts.length} dari {products.length} item
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ccff00]/30 bg-[#ccff00]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#ccff00]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ccff00]" />
            100% Verified Listing
          </span>
        </div>

        {loading ? (
          <div className="rounded-lg border border-zinc-800 bg-[#16181d] p-10 text-center text-xs font-medium text-zinc-400">
            Memuat katalog sepatu dari database...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-[#16181d] p-10 text-center">
            <p className="text-sm font-bold text-zinc-200">
              Belum ada sepatu yang cocok
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Ubah filter kondisi atau kata kunci pencarian katalog.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredProducts.map((item) => {
              const stockCount = getStockCount(item);
              const isOutOfStock = stockCount <= 0;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between rounded-lg border border-zinc-800 bg-[#16181d] p-3 transition hover:border-[#007bff]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1">
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${getConditionBadge(
                            item.condition_type
                          )}`}
                        >
                          {item.condition_type?.toUpperCase() || "BNIB"}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                            isOutOfStock
                              ? "border-red-500/40 bg-red-950/50 text-red-300"
                              : "border-zinc-700 bg-[#1f232b] text-zinc-300"
                          }`}
                        >
                          {isOutOfStock ? "Habis" : `Stok ${stockCount}`}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-zinc-500">
                        #{String(item.id).padStart(3, "0")}
                      </span>
                    </div>

                    <div className="mt-2.5 flex h-24 items-center justify-center overflow-hidden rounded-md bg-white p-2 text-center">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-contain transition duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <span className="text-[11px] font-black uppercase tracking-wider text-zinc-700">
                          {item.name}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-xs font-extrabold text-white line-clamp-1">
                      {item.name}
                    </h3>

                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-1">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-zinc-800 pt-2.5">
                    <div className="min-w-0">
                      <span className="block text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                        Harga
                      </span>
                      <span className="block truncate text-xs font-black text-[#ccff00] sm:text-sm">
                        {formatRupiah(item.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleBuy(item)}
                      className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                        isOutOfStock
                          ? "cursor-not-allowed bg-zinc-800 text-zinc-500"
                          : "bg-[#007bff] text-white hover:bg-[#0062cc]"
                      }`}
                    >
                      {isOutOfStock ? "Habis" : "Beli"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="mt-10">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="text-base font-black tracking-tight text-white">
              Trending Now
            </h2>
            <span className="text-xs font-medium text-zinc-400">
              Explore by Brand
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {BRAND_SHOWCASE.map((item) => {
              const matchingProducts = products.filter((p) =>
                p.name.toLowerCase().includes(item.brand.toLowerCase())
              );
              const sampleProduct = matchingProducts.find((p) => p.image_url);
              const showCustomBanner = !brandImgErrors[item.brand];

              return (
                <button
                  key={item.brand}
                  type="button"
                  onClick={() => handleQuickSearch(item.brand)}
                  className={`group relative h-64 sm:h-72 w-full overflow-hidden rounded-xl border border-zinc-800 bg-gradient-to-br ${item.gradient} text-left transition hover:border-[#007bff]`}
                >
                  {showCustomBanner ? (
                    <img
                      src={item.bannerImage}
                      alt={item.title}
                      onError={() =>
                        setBrandImgErrors((prev) => ({
                          ...prev,
                          [item.brand]: true,
                        }))
                      }
                      className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
                    />
                  ) : sampleProduct?.image_url ? (
                    <div className="flex h-full w-full items-center justify-center p-6">
                      <div className="flex h-40 w-full items-center justify-center rounded-xl bg-white p-4 shadow-md transition duration-300 group-hover:scale-105">
                        <img
                          src={sampleProduct.image_url}
                          alt={item.title}
                          className="h-full w-full object-contain"
                        />
                      </div>
                    </div>
                  ) : null}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80" />

                  <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between">
                    <span className="text-base font-extrabold tracking-tight text-white drop-shadow">
                      {item.title}
                    </span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-sm font-bold text-white transition group-hover:bg-[#007bff]">
                      &rarr;
                    </span>
                  </div>

                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-200 line-clamp-1">
                      {item.subtitle}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#ccff00]/15 border border-[#ccff00]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#ccff00]">
                      {matchingProducts.length} pairs
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-zinc-800 bg-[#16181d] text-zinc-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Kondisi Koleksi
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-400">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFilter("ALL");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-[#ccff00] transition"
                  >
                    Semua Koleksi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFilter("BNIB");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-[#ccff00] transition"
                  >
                    BNIB (Brand New In Box)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFilter("NEW");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-[#ccff00] transition"
                  >
                    New Arrivals
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFilter("SECOND");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-[#ccff00] transition"
                  >
                    Second / Pre-Loved
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Siluet Populer
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-400">
                {[
                  "Adidas Samba",
                  "Adidas Gazelle",
                  "Nike P-6000",
                  "Salomon",
                  "Puma",
                ].map((brand) => (
                  <li key={brand}>
                    <button
                      type="button"
                      onClick={() => handleQuickSearch(brand)}
                      className="hover:text-[#ccff00] transition"
                    >
                      {brand}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Pembayaran
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-400">
                <li>QRIS Instant Scan</li>
                <li>Virtual Account Simulasi</li>
                <li>Transfer Bank BCA</li>
                <li>Stok Otomatis Tersinkron</li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                KicksVault ID
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-400">
                <li>
                  <a href="/" className="hover:text-[#ccff00] transition">
                    Katalog Utama
                  </a>
                </li>
                <li>
                  <a href="/login" className="hover:text-[#ccff00] transition">
                    Customer Sign In / Sign Up
                  </a>
                </li>
                <li>
                  <a href="/admin" className="hover:text-[#ccff00] transition">
                    Admin Inventory &amp; Orders
                  </a>
                </li>
                <li>
                  <a
                    href="/health"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#ccff00] transition"
                  >
                    System Health Check
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Jaminan &amp; Info
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-zinc-400">
                <li>100% Verified Listing</li>
                <li>PostgreSQL Cloud Database</li>
                <li>Live Inventory Sync</li>
                <li>South Tangerang, ID</li>
              </ul>
            </div>
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#007bff] text-xs font-black tracking-tighter text-white">
                KV
              </span>
              <span className="inline-flex items-center rounded-full border border-zinc-700 bg-[#0e0f12] px-4 py-1.5 text-xs font-semibold text-zinc-200">
                Indonesia &nbsp;|&nbsp; {activeLocaleLabel} &nbsp;|&nbsp; Rp IDR
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400">
              <a href="/login" className="hover:text-white transition">
                Terms
              </a>
              <a href="/login" className="hover:text-white transition">
                Privacy
              </a>
              <a href="/health" className="hover:text-white transition">
                Status
              </a>
              <span className="font-semibold text-zinc-300">
                &copy; 2026 KicksVault ID. All Rights Reserved.
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-4 text-xs">
            <span className="font-bold text-[#ccff00]">
              Dibuat oleh Muhammad Ilham Ardiansyah, NIM 241011701433
            </span>
            <span className="text-zinc-400">
              Tugas Cloud Computing, di-deploy di Vercel
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-zinc-800/70 pt-4 text-[11px] text-zinc-500">
            {FOOTER_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setActiveLocaleLabel(lang)}
                className={`transition hover:text-zinc-200 ${
                  activeLocaleLabel === lang ? "font-bold text-[#ccff00]" : ""
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}