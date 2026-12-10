"use client";

import { useEffect, useState } from "react";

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
};

const CONDITION_OPTIONS = [
  { value: "BNIB", label: "BNIB (Brand New In Box)" },
  { value: "New", label: "New (No Box / With Tag)" },
  { value: "Second", label: "Second (Pre-loved)" },
];

const SESSION_KEY = "kv_admin_user";

export default function AdminPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [conditionType, setConditionType] = useState("BNIB");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved));
      }
    } catch {
      // ignore invalid session
    } finally {
      setCheckingSession(false);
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
    if (user) {
      fetchProducts();
    }
  }, [user]);

  async function handleAuthSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authTab,
          name: authTab === "register" ? authName : undefined,
          email: authEmail,
          password: authPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses autentikasi.");
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
      setUser(data.user);
      setAuthName("");
      setAuthEmail("");
      setAuthPassword("");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat masuk."
      );
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage error
    }
    setUser(null);
  }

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
        text: "Produk sepatu berhasil ditambahkan ke katalog publik.",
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

  function formatRupiah(value: number | string) {
    const num = Number(value);
    if (Number.isNaN(num)) return "Rp 0";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num);
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#f4f3f1] flex items-center justify-center text-xs font-medium text-neutral-500">
        Memuat sesi...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f4f3f1] text-neutral-900 flex flex-col">
        <header className="border-b border-neutral-200 bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
            <a href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#006340] text-sm font-black tracking-tighter text-white">
                KV
              </span>
              <div>
                <span className="block text-lg font-extrabold tracking-tight text-neutral-950 leading-none">
                  KicksVault <span className="text-[#006340]">ID</span>
                </span>
                <span className="text-[11px] font-medium text-neutral-500">
                  Admin &amp; Seller Portal
                </span>
              </div>
            </a>

            <a
              href="/"
              className="text-xs font-bold text-neutral-700 hover:text-neutral-950"
            >
              &larr; Kembali ke Katalog
            </a>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-xs">
            <div className="grid grid-cols-2 border-b border-neutral-200">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setAuthError("");
                }}
                className={`pb-3 text-center text-sm font-extrabold transition border-b-2 ${
                  authTab === "login"
                    ? "border-neutral-950 text-neutral-950"
                    : "border-transparent text-neutral-400 hover:text-neutral-700"
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setAuthError("");
                }}
                className={`pb-3 text-center text-sm font-extrabold transition border-b-2 ${
                  authTab === "register"
                    ? "border-neutral-950 text-neutral-950"
                    : "border-transparent text-neutral-400 hover:text-neutral-700"
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              {authTab === "register" && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Contoh: Ilham Ardiansyah"
                    className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-md bg-neutral-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {authLoading
                  ? "Memproses..."
                  : authTab === "login"
                  ? "Log In"
                  : "Sign Up"}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f3f1] text-neutral-900 flex flex-col">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-neutral-950 text-sm font-black tracking-tighter text-white">
              KV
            </span>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-neutral-950 leading-none">
                KicksVault <span className="text-[#006340]">Admin</span>
              </h1>
              <p className="text-[11px] font-medium text-neutral-500">
                Masuk sebagai {user.name} ({user.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex items-center rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-xs font-bold text-neutral-900 transition hover:border-neutral-950"
            >
              &larr; Katalog Publik
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-neutral-800"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-xs">
              <div className="border-b border-neutral-200 pb-3.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#006340]">
                  Admin Panel
                </span>
                <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-neutral-950">
                  Tambah Produk Sepatu
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Item yang disimpan di sini akan langsung tampil di halaman utama.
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

          <section className="lg:col-span-7">
            <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-3.5">
                <div>
                  <h2 className="text-base font-extrabold text-neutral-950">
                    Daftar Inventaris Tersimpan
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Total {products.length} produk di database PostgreSQL
                  </p>
                </div>
              </div>

              {loading ? (
                <p className="py-10 text-center text-xs text-neutral-500">
                  Memuat data inventaris...
                </p>
              ) : products.length === 0 ? (
                <p className="py-10 text-center text-xs text-neutral-500">
                  Belum ada produk di database.
                </p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {products.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-neutral-400">
                            #{String(item.id).padStart(3, "0")}
                          </span>
                          <span className="text-sm font-bold text-neutral-900">
                            {item.name}
                          </span>
                          <span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-extrabold text-neutral-700">
                            {item.condition_type}
                          </span>
                        </div>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-neutral-500">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-extrabold text-[#006340] whitespace-nowrap">
                        {formatRupiah(item.price)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}