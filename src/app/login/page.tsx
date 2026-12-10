"use client";

import { useState } from "react";

const SESSION_KEY = "kv_customer_user";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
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
      const payload =
        mode === "register"
          ? { action: "register", name, email, password, role: "customer" }
          : { action: "login", email, password, requiredRole: "customer" };

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Autentikasi gagal.");
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
      window.location.href = "/";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan autentikasi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0e0f12] text-zinc-100 flex flex-col">
      <header className="border-b border-zinc-800 bg-[#16181d]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#007bff] text-sm font-black tracking-tighter text-white">
              KV
            </span>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-white leading-none">
                KicksVault <span className="text-[#ccff00]">ID</span>
              </span>
              <span className="text-[11px] font-medium text-zinc-400">
                Customer Account Portal
              </span>
            </div>
          </div>

          <a
            href="/"
            className="rounded-full border border-zinc-700 bg-[#1f232b] px-3.5 py-1 text-xs font-bold text-zinc-200 transition hover:border-[#007bff]"
          >
            &larr; Katalog
          </a>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#16181d] p-6 shadow-xs">
          <div className="flex rounded-lg border border-zinc-800 bg-[#0e0f12] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-md py-2 transition ${
                mode === "login"
                  ? "bg-[#007bff] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 rounded-md py-2 transition ${
                mode === "register"
                  ? "bg-[#007bff] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-zinc-300">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama pembeli"
                  className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-zinc-300">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@email.com"
                className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-zinc-300">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-1.5 w-full rounded-md border border-zinc-700 bg-[#0e0f12] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#007bff] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-md border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs font-medium text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#007bff] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0062cc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Masuk ke Katalog"
                : "Daftar Akun Customer"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}