"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ClipboardList, Eye, Loader2, Pencil, Plus, RefreshCw, Search, ShoppingBag, Trash2, X } from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "sonner";
import Axios from "@/hooks/useAxios";
import { useSiteSettings } from "@/hooks/useSiteSettings";

type Status = "PENDING" | "CONFIRMED" | "PROCESSING" | "COMPLETED" | "CANCELLED";
type Origin = "WEBSITE" | "ADMIN_MANUAL";
type Order = {
  id: string; orderNumber: string; customerName: string; phone: string; email: string | null;
  address: string; message: string | null; channel: string; origin: Origin; createdById: string | null;
  createdByName: string | null; status: Status; estimatedTotal: number | null; deliveryArea: string | null;
  deliveryFee: number; paymentMethod: string; adminNote: string | null; createdAt: string;
  items: { productName: string; quantity: number; unitPrice: number; subtotal: number }[];
};
type Product = { id: string; name: string; sku: string; price: number; salePrice: number | null; freeDelivery: boolean };
type Summary = { total: number; pending: number; website: number; manual: number };
const statuses: Status[] = ["PENDING", "CONFIRMED", "PROCESSING", "COMPLETED", "CANCELLED"];
const statusText: Record<Status, string> = { PENDING: "নতুন অর্ডার", CONFIRMED: "নিশ্চিত", PROCESSING: "প্রস্তুত হচ্ছে", COMPLETED: "সম্পন্ন", CANCELLED: "বাতিল" };
const emptySummary: Summary = { total: 0, pending: 0, website: 0, manual: 0 };
const money = (amount: number) => `৳${amount.toLocaleString("en-BD")}`;

export default function OrdersManagement() {
  const settings = useSiteSettings();
  const [orders, setOrders] = useState<Order[]>([]);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [origin, setOrigin] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({ customerName: "", phone: "", email: "", address: "", message: "", adminNote: "" });
  const [manualForm, setManualForm] = useState({ customerName: "", phone: "", email: "", address: "", productId: "", quantity: "1", area: "INSIDE_DHAKA" as "INSIDE_DHAKA" | "OUTSIDE_DHAKA", message: "" });

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [listResponse, summaryResponse] = await Promise.all([
        Axios.get("/orders", { params: { page, limit: 20, ...(search ? { search } : {}), ...(status ? { status } : {}), ...(origin ? { origin } : {}) } }),
        Axios.get("/orders/summary"),
      ]);
      setOrders(listResponse.data?.data?.items ?? []);
      setTotal(listResponse.data?.data?.total ?? 0);
      setSummary(summaryResponse.data?.data ?? emptySummary);
    } catch { toast.error("অর্ডার লোড করা যায়নি"); }
    finally { setLoading(false); }
  }, [page, search, status, origin]);
  useEffect(() => { void fetchOrders(); }, [fetchOrders]);

  const openManualForm = async () => {
    setManualOpen(true);
    if (products.length) return;
    setProductsLoading(true);
    try {
      const response = await Axios.get("/products?status=PUBLISHED&limit=100");
      setProducts(response.data?.data?.items ?? []);
    } catch { toast.error("পণ্যের তালিকা লোড করা যায়নি"); }
    finally { setProductsLoading(false); }
  };

  const selectedProduct = useMemo(() => products.find((product) => product.id === manualForm.productId), [products, manualForm.productId]);
  const unitPrice = selectedProduct ? Number(selectedProduct.salePrice ?? selectedProduct.price) : 0;
  const manualFreeDelivery = Boolean(selectedProduct && settings.freeDeliveryActive && (settings.freeDeliveryMode === "ALL" || selectedProduct.freeDelivery));
  const manualDeliveryFee = manualFreeDelivery ? 0 : manualForm.area === "INSIDE_DHAKA" ? Number(settings.insideDhakaDeliveryFee) : Number(settings.outsideDhakaDeliveryFee);
  const manualTotal = unitPrice * Math.max(1, Number(manualForm.quantity) || 1) + manualDeliveryFee;

  const updateStatus = async (order: Order, next: Status) => {
    setBusy(order.id);
    try {
      await Axios.patch(`/orders/${order.id}/status`, { status: next });
      toast.success(`অর্ডার ${statusText[next]} হিসেবে আপডেট হয়েছে`);
      await fetchOrders();
    } catch { toast.error("অর্ডারের স্ট্যাটাস আপডেট হয়নি"); }
    finally { setBusy(""); }
  };

  const openEdit = (order: Order) => {
    setEditingOrder(order);
    setEditForm({
      customerName: order.customerName,
      phone: order.phone,
      email: order.email ?? "",
      address: order.address,
      message: order.message ?? "",
      adminNote: order.adminNote ?? "",
    });
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingOrder) return;
    const confirmation = await Swal.fire({
      title: "অর্ডারটি আপডেট করবেন?",
      text: "গ্রাহকের তথ্য ও নোট পরিবর্তন হবে।",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#E63946",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "হ্যাঁ, আপডেট করুন",
      cancelButtonText: "ফিরে যান",
      reverseButtons: true,
    });
    if (!confirmation.isConfirmed) return;
    setSavingEdit(true);
    try {
      await Axios.patch(`/orders/${editingOrder.id}`, {
        customerName: editForm.customerName,
        phone: editForm.phone,
        email: editForm.email || null,
        address: editForm.address,
        message: editForm.message || null,
        adminNote: editForm.adminNote || null,
      });
      toast.success("অর্ডারের তথ্য আপডেট হয়েছে");
      setEditingOrder(null);
      await fetchOrders();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "অর্ডার আপডেট করা যায়নি");
    } finally { setSavingEdit(false); }
  };

  const deleteOrder = async (order: Order) => {
    const confirmation = await Swal.fire({
      title: "অর্ডারটি মুছে ফেলবেন?",
      html: `<strong>${order.orderNumber}</strong><br/>এই কাজটি আর ফেরানো যাবে না।`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "হ্যাঁ, মুছুন",
      cancelButtonText: "বাতিল",
      reverseButtons: true,
    });
    if (!confirmation.isConfirmed) return;
    setBusy(order.id);
    try {
      await Axios.delete(`/orders/${order.id}`);
      toast.success("অর্ডার মুছে ফেলা হয়েছে");
      await fetchOrders();
    } catch { toast.error("অর্ডার মুছে ফেলা যায়নি"); }
    finally { setBusy(""); }
  };

  const createManualOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!manualForm.productId) { toast.error("একটি পণ্য নির্বাচন করুন"); return; }
    setSavingManual(true);
    try {
      await Axios.post("/orders/manual", {
        customerName: manualForm.customerName,
        phone: manualForm.phone,
        ...(manualForm.email ? { email: manualForm.email } : {}),
        address: manualForm.address,
        channel: "COD",
        deliveryArea: manualFreeDelivery ? "NATIONWIDE_FREE" : manualForm.area,
        items: [{ productId: manualForm.productId, quantity: Number(manualForm.quantity) || 1 }],
        ...(manualForm.message ? { message: manualForm.message } : {}),
      });
      toast.success("ম্যানুয়াল অর্ডার তৈরি হয়েছে");
      setManualOpen(false);
    setManualForm({ customerName: "", phone: "", email: "", address: "", productId: "", quantity: "1", area: "INSIDE_DHAKA", message: "" });
      setPage(1);
      await fetchOrders();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "ম্যানুয়াল অর্ডার তৈরি করা যায়নি");
    } finally { setSavingManual(false); }
  };

  return <div className="space-y-5 p-10">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Operations</p><h1 className="mt-1 text-2xl font-bold text-secondary">অর্ডার ম্যানেজমেন্ট</h1><p className="mt-1 text-sm text-secondary/65">ওয়েবসাইট ও ম্যানুয়াল অর্ডার দেখুন, তৈরি করুন এবং স্ট্যাটাস আপডেট করুন।</p></div><div className="flex gap-2"><button type="button" onClick={() => void fetchOrders()} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-white px-4 text-sm font-semibold text-secondary hover:bg-slate-50"><RefreshCw className="size-4" /> রিফ্রেশ</button><button type="button" onClick={() => void openManualForm()} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"><Plus className="size-4" /> ম্যানুয়াল অর্ডার</button></div></div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="মোট অর্ডার" value={summary.total} icon={<ShoppingBag className="size-5" />} /><SummaryCard label="নতুন অর্ডার" value={summary.pending} icon={<ClipboardList className="size-5" />} /><SummaryCard label="ওয়েবসাইট থেকে" value={summary.website} icon={<span className="text-lg">🌐</span>} /><SummaryCard label="ম্যানুয়াল অর্ডার" value={summary.manual} icon={<span className="text-lg">✍️</span>} /></div>

    <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 xl:flex-row"><label className="flex h-10 flex-1 items-center gap-2 rounded-lg border px-3"><Search className="size-4 text-slate-400" /><input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="অর্ডার নম্বর, নাম বা ফোন দিয়ে খুঁজুন" className="w-full bg-transparent text-sm outline-none" /></label><select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="">সব স্ট্যাটাস</option>{statuses.map((s) => <option key={s} value={s}>{statusText[s]}</option>)}</select><select value={origin} onChange={(e) => { setPage(1); setOrigin(e.target.value); }} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="">সব অর্ডারের উৎস</option><option value="WEBSITE">ওয়েবসাইটের অর্ডার</option><option value="ADMIN_MANUAL">ম্যানুয়াল অর্ডার</option></select><span className="self-center whitespace-nowrap text-sm text-secondary/60">এই তালিকায় {total}টি</span></div>

    <div className="overflow-hidden rounded-xl border bg-white shadow-sm"><div className="overflow-x-auto">{loading ? <div className="flex min-h-48 items-center justify-center text-secondary/60"><Loader2 className="mr-2 size-5 animate-spin" /> অর্ডার লোড হচ্ছে</div> : orders.length === 0 ? <div className="py-16 text-center text-secondary/60"><ShoppingBag className="mx-auto mb-3 size-8" />কোনো অর্ডার পাওয়া যায়নি।</div> : <table className="w-full min-w-[900px] border-collapse text-left"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-secondary/60"><tr><th className="px-4 py-4">#</th><th className="px-5 py-4">অর্ডার</th><th className="px-5 py-4">গ্রাহক</th><th className="px-5 py-4">মোট</th><th className="px-5 py-4">স্ট্যাটাস</th><th className="px-5 py-4">Actions</th></tr></thead><tbody className="divide-y">{orders.map((order, i) => <tr key={order.id} className="align-top hover:bg-slate-50/60"><td className="whitespace-nowrap px-4 py-5 text-sm text-secondary/55">{((page - 1) * 20 + i + 1).toLocaleString("bn-BD")}</td><td className="px-5 py-5"><p className="whitespace-nowrap font-bold text-secondary">{order.orderNumber}</p><p className="mt-2 whitespace-nowrap text-xs text-secondary/55">{new Date(order.createdAt).toLocaleString("bn-BD")}</p></td><td className="min-w-52 px-5 py-5"><div className="space-y-2"><p className="font-semibold text-secondary">{order.customerName}</p><a className="block w-fit whitespace-nowrap text-sm text-primary underline" href={`tel:${order.phone}`}>{order.phone}</a><p className="break-words text-xs leading-5 text-secondary/70">{order.address}</p></div></td><td className="whitespace-nowrap px-5 py-5 font-bold text-secondary">{money(order.estimatedTotal ?? 0)}</td><td className="px-5 py-5"><select aria-label={`${order.orderNumber} স্ট্যাটাস`} disabled={busy === order.id} value={order.status} onChange={(e) => void updateStatus(order, e.target.value as Status)} className="h-9 min-w-36 rounded-lg border bg-white px-2 text-sm font-medium disabled:opacity-50">{statuses.map((s) => <option key={s} value={s}>{statusText[s]}</option>)}</select></td><td className="px-5 py-5"><div className="flex items-center gap-1"><button type="button" title="অর্ডার দেখুন" onClick={() => setViewingOrder(order)} className="rounded-lg p-2 text-secondary hover:bg-accent" aria-label="অর্ডার দেখুন"><Eye className="size-4" /></button><button type="button" title="অর্ডার সম্পাদনা" onClick={() => openEdit(order)} className="rounded-lg p-2 text-primary hover:bg-primary/10" aria-label="অর্ডার সম্পাদনা"><Pencil className="size-4" /></button><button type="button" title="অর্ডার মুছুন" disabled={busy === order.id} onClick={() => void deleteOrder(order)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-40" aria-label="অর্ডার মুছুন"><Trash2 className="size-4" /></button></div></td></tr>)}</tbody></table>}</div></div>

    <div className="flex items-center justify-between"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-lg border bg-white px-4 py-2 text-sm disabled:opacity-40">আগের পৃষ্ঠা</button><span className="text-sm text-secondary/60">পৃষ্ঠা {page} / {Math.max(1, Math.ceil(total / 20))}</span><button type="button" disabled={page >= Math.ceil(total / 20) || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border bg-white px-4 py-2 text-sm disabled:opacity-40">পরের পৃষ্ঠা</button></div>

    {viewingOrder && <div className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingOrder(null); }}><div role="dialog" aria-modal="true" aria-labelledby="view-order-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-start justify-between border-b p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-primary">অর্ডারের বিস্তারিত</p><h2 id="view-order-title" className="mt-1 text-xl font-bold text-secondary">{viewingOrder.orderNumber}</h2></div><button type="button" onClick={() => setViewingOrder(null)} className="rounded-lg p-2 text-secondary/60 hover:bg-slate-100" aria-label="বন্ধ করুন"><X className="size-5" /></button></div><div className="space-y-5 p-5"><div className="grid gap-4 sm:grid-cols-2"><Detail label="গ্রাহক" value={viewingOrder.customerName} /><Detail label="মোবাইল" value={viewingOrder.phone} /><Detail label="ইমেইল" value={viewingOrder.email || "—"} /><Detail label="উৎস" value={viewingOrder.origin === "ADMIN_MANUAL" ? `ম্যানুয়াল · ${viewingOrder.createdByName || "অ্যাডমিন"}` : "ওয়েবসাইট"} /><Detail label="ঠিকানা" value={viewingOrder.address} /><Detail label="ডেলিভারি" value={viewingOrder.deliveryArea === "NATIONWIDE_FREE" ? "সারা বাংলাদেশে ফ্রি" : `${viewingOrder.deliveryArea === "INSIDE_DHAKA" ? "ঢাকার ভেতরে" : viewingOrder.deliveryArea === "OUTSIDE_DHAKA" ? "ঢাকার বাইরে" : "উল্লেখ নেই"} · ${money(viewingOrder.deliveryFee)}`} /></div><div className="rounded-xl border p-4"><h3 className="mb-3 font-semibold text-secondary">পণ্যের তালিকা</h3>{viewingOrder.items.map((item, index) => <div key={`${item.productName}-${index}`} className="flex justify-between gap-4 border-b py-2 last:border-0"><span>{item.productName} × {item.quantity}</span><span className="whitespace-nowrap">{money(item.subtotal)}</span></div>)}<div className="mt-3 flex justify-between border-t pt-3 font-bold"><span>সর্বমোট টাকা</span><span>{money(viewingOrder.estimatedTotal ?? 0)}</span></div></div>{viewingOrder.message && <Detail label="গ্রাহকের অর্ডার নোট" value={viewingOrder.message} />}{viewingOrder.adminNote && <Detail label="অ্যাডমিন নোট" value={viewingOrder.adminNote} />}<Detail label="তৈরির সময়" value={new Date(viewingOrder.createdAt).toLocaleString("bn-BD")} /></div></div></div>}

    {editingOrder && <div className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingEdit) setEditingOrder(null); }}><div role="dialog" aria-modal="true" aria-labelledby="edit-order-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-start justify-between border-b p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-primary">অর্ডার সম্পাদনা</p><h2 id="edit-order-title" className="mt-1 text-xl font-bold text-secondary">{editingOrder.orderNumber}</h2><p className="mt-1 text-sm text-secondary/60">এখানে গ্রাহকের তথ্য ও অর্ডার নোট সম্পাদনা করুন।</p></div><button type="button" onClick={() => setEditingOrder(null)} disabled={savingEdit} className="rounded-lg p-2 text-secondary/60 hover:bg-slate-100 disabled:opacity-50" aria-label="বন্ধ করুন"><X className="size-5" /></button></div><form onSubmit={saveEdit} className="space-y-4 p-5"><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-semibold text-secondary">গ্রাহকের নাম *<input required value={editForm.customerName} onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label><label className="space-y-1 text-sm font-semibold text-secondary">মোবাইল নম্বর *<input required inputMode="tel" pattern="(\+?88)?01[3-9][0-9]{8}" title="সঠিক বাংলাদেশি মোবাইল নম্বর দিন, যেমন 01XXXXXXXXX" maxLength={14} value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label></div><label className="block space-y-1 text-sm font-semibold text-secondary">ইমেইল<input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label><label className="block space-y-1 text-sm font-semibold text-secondary">ঠিকানা *<textarea required minLength={5} rows={3} value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" /></label><label className="block space-y-1 text-sm font-semibold text-secondary">গ্রাহকের অর্ডার নোট<textarea rows={2} value={editForm.message} onChange={(e) => setEditForm({ ...editForm, message: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" /></label><label className="block space-y-1 text-sm font-semibold text-secondary">অ্যাডমিন নোট<textarea rows={2} value={editForm.adminNote} onChange={(e) => setEditForm({ ...editForm, adminNote: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" /></label><div className="flex justify-end gap-2 border-t pt-4"><button type="button" disabled={savingEdit} onClick={() => setEditingOrder(null)} className="rounded-lg border px-4 py-2 text-sm">বাতিল</button><button type="submit" disabled={savingEdit} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{savingEdit && <Loader2 className="size-4 animate-spin" />}পরিবর্তন সংরক্ষণ</button></div></form></div></div>}

    {manualOpen && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setManualOpen(false); }}><div role="dialog" aria-modal="true" aria-labelledby="manual-order-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="sticky top-0 z-10 flex items-start justify-between border-b bg-white p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-primary">অ্যাডমিন এন্ট্রি</p><h2 id="manual-order-title" className="mt-1 text-xl font-bold text-secondary">নতুন ম্যানুয়াল অর্ডার</h2><p className="mt-1 text-sm text-secondary/60">অর্ডারটি কে তৈরি করেছেন সেটিও record হবে।</p></div><button type="button" onClick={() => setManualOpen(false)} className="rounded-lg p-2 text-secondary/60 hover:bg-slate-100" aria-label="বন্ধ করুন"><X className="size-5" /></button></div><form onSubmit={createManualOrder} className="space-y-4 p-5"><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-semibold text-secondary">গ্রাহকের নাম *<input required value={manualForm.customerName} onChange={(e) => setManualForm({ ...manualForm, customerName: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label><label className="space-y-1 text-sm font-semibold text-secondary">মোবাইল নম্বর *<input required inputMode="tel" pattern="(\+?88)?01[3-9][0-9]{8}" title="সঠিক বাংলাদেশি মোবাইল নম্বর দিন, যেমন 01XXXXXXXXX" maxLength={14} value={manualForm.phone} onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label></div><label className="block space-y-1 text-sm font-semibold text-secondary">ইমেইল<input type="email" value={manualForm.email} onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label><label className="block space-y-1 text-sm font-semibold text-secondary">পণ্য *{productsLoading ? <span className="ml-2 font-normal text-secondary/60">পণ্য লোড হচ্ছে...</span> : null}<select required value={manualForm.productId} onChange={(e) => setManualForm({ ...manualForm, productId: e.target.value })} disabled={productsLoading} className="mt-1 h-11 w-full rounded-lg border bg-white px-3 font-normal"><option value="">পণ্য নির্বাচন করুন</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.sku} · {money(Number(product.salePrice ?? product.price))}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-semibold text-secondary">পরিমাণ *<input required type="number" min="1" step="1" value={manualForm.quantity} onChange={(e) => setManualForm({ ...manualForm, quantity: e.target.value })} className="mt-1 h-10 w-full rounded-lg border px-3 font-normal" /></label><label className="space-y-1 text-sm font-semibold text-secondary">ডেলিভারি এলাকা *<select value={manualForm.area} onChange={(e) => setManualForm({ ...manualForm, area: e.target.value as "INSIDE_DHAKA" | "OUTSIDE_DHAKA" })} className="mt-1 h-10 w-full rounded-lg border bg-white px-3 font-normal"><option value="INSIDE_DHAKA">ঢাকার ভেতরে</option><option value="OUTSIDE_DHAKA">ঢাকার বাইরে</option></select></label></div><label className="block space-y-1 text-sm font-semibold text-secondary">সম্পূর্ণ ঠিকানা *<textarea required minLength={5} rows={3} value={manualForm.address} onChange={(e) => setManualForm({ ...manualForm, address: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" /></label><label className="block space-y-1 text-sm font-semibold text-secondary">অর্ডার নোট<textarea rows={2} value={manualForm.message} onChange={(e) => setManualForm({ ...manualForm, message: e.target.value })} placeholder="গ্রাহকের পছন্দ বা ডেলিভারি নির্দেশনা" className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" /></label><div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm"><span>{manualFreeDelivery ? "সারা বাংলাদেশে ফ্রি ডেলিভারি campaign প্রযোজ্য" : "পণ্যের মূল্য ও ডেলিভারি চার্জসহ মোট"}</span><strong className="text-base text-secondary">{money(manualTotal)}</strong></div><p className="rounded-lg bg-accent p-3 text-xs leading-5 text-secondary">এটি ক্যাশ অন ডেলিভারি অর্ডার। তৈরি হওয়ার পর তালিকায় “ম্যানুয়াল” উৎস ও creator-এর পরিচয় দেখা যাবে।</p><div className="flex justify-end gap-2 border-t pt-4"><button type="button" onClick={() => setManualOpen(false)} className="rounded-lg border px-4 py-2 text-sm">বাতিল</button><button type="submit" disabled={savingManual || productsLoading || !products.length} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{savingManual && <Loader2 className="size-4 animate-spin" />}অর্ডার তৈরি করুন</button></div></form></div></div>}
  </div>;
}

function SummaryCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <div className="flex items-center justify-between rounded-xl border bg-white p-4 shadow-sm"><div><p className="text-sm text-secondary/60">{label}</p><p className="mt-1 text-2xl font-bold text-secondary">{value.toLocaleString("bn-BD")}</p></div><span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">{icon}</span></div>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-medium text-secondary/55">{label}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-secondary">{value}</p></div>;
}
