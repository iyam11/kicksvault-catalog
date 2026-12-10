"use client";

import { useEffect, useState } from "react";

type Product = {
  id: number;
  name: string;
  condition_type: string;
  price: number | string;
  description: string | null;
  image_url?: string | null;
  created_at?: string;
};

type OrderItem = {
  id: number;
  product_name: string;
  condition_type: string;
  price: number | string;
  customer_name: string;
  customer_email: string;
  recipient_name?: string | null;
  phone?: string | null;
  shipping_address?: string | null;
  city?: string | null;
  postal_code?: string | null;
  payment_method: string;
  payment_reference: string;
  status: string;
  tracking_number?: string | null;
  created_at?: string;
};

type AuthUser = {
  id: number;
  name: string;
  email: string;
  role?: string;
};

const CONDITION_OPTIONS = [
  { value: "BNIB", label: "BNIB (Brand New In Box)" },
  { value: "New", label: "New (No Box / With Tag)" },
  { value: "Second", label: "Second (Pre-loved)" },
];

const ORDER_STATUS_OPTIONS = [
  "Lunas (Simulasi)",
  "Diverifikasi Vault",
  "Dikirim",
  "Selesai",
];

const SESSION_KEY = "kv_admin_user";

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 700;
        let width = img.width;
        let height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas tidak tersedia"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", 0.82));
      };
      img.onerror = () => reject(new Error("File gambar tidak valid."));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

export default function AdminPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);

  const [editingPhotoId, setEditingPhotoId] = useState<number | null>(null);
  const [editingPhotoUrl, setEditingPhotoUrl] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);

  const [name, setName] = useState("");
  const [conditionType, setConditionType] = useState("BNIB");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");

  const [statusDraft, setStatusDraft] = useState<Record<number, string>>({});
  const [resiDraft, setResiDraft] = useState<Record<number, string>>({});

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed: AuthUser = JSON.parse(saved);
        if (parsed.role === "admin") {
          setUser(parsed);
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
      }
    } catch {
      // ignore invalid session
    } finally {
      setCheckingSession(false);
    }
  }, []);

  async function fetchAdminData() {
    try {
      setLoading(true);
      const [prodRes, ordRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
      ]);
      const [prodData, ordData] = await Promise.all([
        prodRes.json(),
        ordRes.json(),
      ]);

      if (prodRes.ok && Array.isArray(prodData.products)) {
        setProducts(prodData.products);
      }
      if (ordRes.ok && Array.isArray(ordData.orders)) {
        setOrders(ordData.orders);
        const nextStatus: Record<number, string> = {};
        const nextResi: Record<number, string> = {};
        for (const o of ordData.orders as OrderItem[]) {
          nextStatus[o.id] = o.status || "Lunas (Simulasi)";
          nextResi[o.id] = o.tracking_number || "";
        }
        setStatusDraft(nextStatus);
        setResiDraft(nextResi);
      }
    } catch {
      // ignore initial fetch error
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) {
      fetchAdminData();
    }
  }, [user]);

  async function handleAdminLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: authEmail,
          password: authPassword,
          requiredRole: "admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal login admin.");
      }

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
      setUser(data.user);
      setAuthEmail("");
      setAuthPassword("");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat login."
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

  async function handleNewFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memproses foto.",
      });
    }
  }

  async function handleEditFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setEditingPhotoUrl(dataUrl);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memproses foto.",
      });
    }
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
          image_url: imageUrl.trim() || null,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan produk");

      setName("");
      setConditionType("BNIB");
      setPrice("");
      setImageUrl("");
      setDescription("");
      setMessage({
        type: "success",
        text: "Produk sepatu berhasil ditambahkan ke katalog publik.",
      });
      await fetchAdminData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveProductPhoto(productId: number) {
    setSavingPhoto(true);
    setMessage(null);
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: productId,
          image_url: editingPhotoUrl.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan foto.");
      setEditingPhotoId(null);
      setEditingPhotoUrl("");
      setMessage({
        type: "success",
        text: "Foto sepatu berhasil diperbarui.",
      });
      await fetchAdminData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan foto.",
      });
    } finally {
      setSavingPhoto(false);
    }
  }

  async function handleDeleteProduct(productId: number) {
    setMessage(null);
    setDeletingId(productId);
    try {
      const res = await fetch(`/api/products?id=${productId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus produk.");
      setMessage({
        type: "success",
        text: "Produk dihapus dari katalog.",
      });
      await fetchAdminData();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus produk.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleUpdateOrder(orderId: number) {
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          status: statusDraft[orderId] || "Lunas (Simulasi)",
          tracking_number: resiDraft[orderId] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui order.");
      await fetchAdminData();
    } catch {
      // ignore error
    } finally {
      setUpdatingOrderId(null);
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
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-neutral-950 text-sm font-black tracking-tighter text-white">
                KV
              </span>
              <div>
                <span className="block text-lg font-extrabold tracking-tight text-neutral-950 leading-none">
                  KicksVault <span className="text-[#006340]">Admin</span>
                </span>
                <span className="text-[11px] font-medium text-neutral-500">
                  Restricted Admin Login
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-xs">
            <div className="border-b border-neutral-200 pb-3.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#006340]">
                Admin Access Only
              </span>
              <h1 className="mt-0.5 text-lg font-extrabold tracking-tight text-neutral-950">
                Log In Pengelola Katalog
              </h1>
              <p className="mt-0.5 text-xs text-neutral-500">
                Masuk dengan akun berstatus admin untuk mengelola inventaris.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                  Email Admin
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@email.com"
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
                  placeholder="Masukkan password"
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
                {authLoading ? "Memverifikasi..." : "Log In Admin"}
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

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-neutral-800"
          >
            Log Out
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6">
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
                  Item yang disimpan di sini akan langsung tampil di halaman
                  utama.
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
                    Foto Sepatu (Upload File atau Tempel URL)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleNewFileChange}
                    className="mt-1.5 block w-full text-xs text-neutral-600 file:mr-3 file:rounded file:border-0 file:bg-neutral-950 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-neutral-800"
                  />
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Atau tempel URL gambar https://..."
                    className="mt-2 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#006340] focus:outline-none"
                  />
                  {imageUrl && (
                    <div className="mt-2 flex items-center gap-2 rounded border border-neutral-200 bg-[#f4f3f1] p-2">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="h-12 w-12 rounded bg-white object-contain p-1"
                      />
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="text-[11px] font-bold text-red-600 underline"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  )}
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
                    <li key={item.id} className="py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="h-12 w-12 rounded border border-neutral-200 bg-[#f4f3f1] object-contain p-1 shrink-0"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded border border-dashed border-neutral-300 bg-[#f4f3f1] text-[9px] font-bold text-neutral-400 shrink-0">
                              No Foto
                            </div>
                          )}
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
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-extrabold text-[#006340] whitespace-nowrap">
                            {formatRupiah(item.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (editingPhotoId === item.id) {
                                setEditingPhotoId(null);
                                setEditingPhotoUrl("");
                              } else {
                                setEditingPhotoId(item.id);
                                setEditingPhotoUrl(item.image_url || "");
                              }
                            }}
                            className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-bold text-neutral-800 hover:border-neutral-950"
                          >
                            Foto
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => handleDeleteProduct(item.id)}
                            className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            {deletingId === item.id ? "..." : "Hapus"}
                          </button>
                        </div>
                      </div>

                      {editingPhotoId === item.id && (
                        <div className="mt-2.5 rounded-md border border-neutral-200 bg-[#f4f3f1] p-3 space-y-2">
                          <p className="text-[11px] font-bold text-neutral-700">
                            Pasang / Ganti Foto untuk {item.name}
                          </p>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleEditFileChange}
                            className="block w-full text-xs text-neutral-600 file:mr-2.5 file:rounded file:border-0 file:bg-neutral-950 file:px-2.5 file:py-1 file:text-[11px] file:font-bold file:text-white"
                          />
                          <input
                            type="text"
                            value={editingPhotoUrl}
                            onChange={(e) => setEditingPhotoUrl(e.target.value)}
                            placeholder="Atau tempel URL gambar https://..."
                            className="w-full rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPhotoId(null);
                                setEditingPhotoUrl("");
                              }}
                              className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-bold text-neutral-700"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={savingPhoto}
                              onClick={() => handleSaveProductPhoto(item.id)}
                              className="rounded bg-[#006340] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#004f33] disabled:opacity-50"
                            >
                              {savingPhoto ? "Menyimpan..." : "Simpan Foto"}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <section className="rounded-lg border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3.5">
            <div>
              <h2 className="text-base font-extrabold text-neutral-950">
                Pesanan Masuk (Orders)
              </h2>
              <p className="text-xs text-neutral-500">
                Total {orders.length} transaksi tercatat dari checkout customer
              </p>
            </div>
            <button
              type="button"
              onClick={fetchAdminData}
              className="rounded-md border border-neutral-300 bg-[#f4f3f1] px-3 py-1.5 text-xs font-bold text-neutral-800 hover:border-neutral-950"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-neutral-500">
              Memuat daftar pesanan...
            </p>
          ) : orders.length === 0 ? (
            <p className="py-8 text-center text-xs text-neutral-500">
              Belum ada pesanan masuk.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between gap-3 py-3.5 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-neutral-400">
                        #{String(ord.id).padStart(4, "0")}
                      </span>
                      <span className="text-sm font-extrabold text-neutral-950">
                        {ord.product_name}
                      </span>
                      <span className="rounded bg-[#006340]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#006340]">
                        {ord.status}
                      </span>
                      {ord.tracking_number && (
                        <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-bold text-neutral-700">
                          Resi: {ord.tracking_number}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-neutral-600">
                      Pembeli:{" "}
                      <span className="font-bold text-neutral-900">
                        {ord.recipient_name || ord.customer_name}
                      </span>{" "}
                      ({ord.customer_email})
                      {ord.phone ? ` • HP: ${ord.phone}` : ""}
                    </p>

                    {(ord.shipping_address || ord.city) && (
                      <p className="text-[11px] text-neutral-500">
                        Alamat: {ord.shipping_address || "-"}
                        {ord.city ? `, ${ord.city}` : ""}
                        {ord.postal_code ? ` ${ord.postal_code}` : ""}
                      </p>
                    )}

                    <p className="text-[11px] font-semibold text-neutral-500">
                      Pembayaran:{" "}
                      <span className="font-bold text-neutral-800">
                        {ord.payment_method}
                      </span>{" "}
                      &bull; Ref/VA:{" "}
                      <span className="font-mono font-bold text-neutral-800">
                        {ord.payment_reference}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <span className="mr-1 text-sm font-black text-[#006340] whitespace-nowrap">
                      {formatRupiah(ord.price)}
                    </span>
                    <select
                      value={statusDraft[ord.id] ?? ord.status}
                      onChange={(e) =>
                        setStatusDraft((prev) => ({
                          ...prev,
                          [ord.id]: e.target.value,
                        }))
                      }
                      className="rounded border border-neutral-300 bg-white px-2 py-1 text-[11px] font-bold text-neutral-800"
                    >
                      {ORDER_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={resiDraft[ord.id] ?? ord.tracking_number ?? ""}
                      onChange={(e) =>
                        setResiDraft((prev) => ({
                          ...prev,
                          [ord.id]: e.target.value,
                        }))
                      }
                      placeholder="No. Resi"
                      className="w-28 rounded border border-neutral-300 bg-white px-2 py-1 text-[11px] text-neutral-900"
                    />
                    <button
                      type="button"
                      disabled={updatingOrderId === ord.id}
                      onClick={() => handleUpdateOrder(ord.id)}
                      className="rounded bg-neutral-950 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-neutral-800 disabled:opacity-50"
                    >
                      {updatingOrderId === ord.id ? "..." : "Simpan"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}