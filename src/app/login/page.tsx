"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SESSION_KEY = "kv_customer_user";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authTab,
          name: authTab === "register" ? name : undefined,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses autentikasi customer.");
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
      router.push("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat masuk."
      );
      setLoading(false);
    }
  }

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
                Customer Account
              </span>
            </div>
          </a>

          <a
            href="/"
            className="text-xs font-bold text-neutral-700 hover:text-neutral-950"
          >
            &larr; Kembali ke Beranda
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
                setError("");
              }}
              className={`pb-3 text-center text-sm font-extrabold transition border-b-2 ${
                authTab === "login"
                  ? "border-neutral-950 text-neutral-950"
                  : "border-transparent text-neutral-400 hover:text-neutral-700"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setError("");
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

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {authTab === "register" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-1.5 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-neutral-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : authTab === "login"
                ? "Sign In"
                : "Sign Up"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}