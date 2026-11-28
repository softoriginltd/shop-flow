"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Check, Loader2, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Axios from "@/hooks/useAxios";
import { useAuth } from "@/hooks/useAuth";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { getGuestWishlist, getWishlistQuantities, removeGuestWishlistItem, removeWishlistQuantity, setWishlistQuantity, type WishlistItem } from "@/lib/wishlist-storage";
import { notifyWishlistChanged } from "@/lib/wishlist-events";
import QuantityControl from "@/components/Product/QuantityControl";

type WishlistResponse = { items?: WishlistItem[]; meta?: { total?: number } };
type ApiResponse<T> = T | { data?: T };
type DeliveryArea = "INSIDE_DHAKA" | "OUTSIDE_DHAKA" | "";

const money = (amount: number) => `৳${amount.toLocaleString("en-BD")}`;

const getImageUrl = (value: string | null) => {
  if (!value) return "/assets/banner/banner1.png";
  if (/^https?:\/\//i.test(value)) return value;
  const server = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/api\/v1\/?$/, "");
  return server ? `${server}${value.startsWith("/") ? "" : "/"}${value}` : value;
};

export default function WishlistCheckout() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const settings = useSiteSettings();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [area, setArea] = useState<DeliveryArea>("");
  const [loadingItems, setLoadingItems] = useState(true);
  const [removingItemId, setRemovingItemId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ customerName: "", phone: "", address: "" });

  useEffect(() => {
    if (authLoading) return;
    let active = true;

    const loadItems = async () => {
      const guestItems = getGuestWishlist();
      if (!isAuthenticated) {
        if (active) {
          setItems(guestItems);
          const savedQuantities = getWishlistQuantities();
          setQuantities(Object.fromEntries(guestItems.map((item) => [item.productId, savedQuantities[item.productId] || 1])));
        }
        setLoadingItems(false);
        return;
      }

      try {
        const response = await Axios.get<ApiResponse<WishlistResponse>>("/wishlist?limit=100", { withCredentials: true });
        const payload = ("data" in response.data ? response.data.data : response.data) as WishlistResponse;
        const serverItems = payload?.items || [];
        const serverIds = new Set(serverItems.map((item) => item.productId));
        const combined = [...serverItems, ...guestItems.filter((item) => !serverIds.has(item.productId))];
        if (active) {
          setItems(combined);
          const savedQuantities = getWishlistQuantities();
          setQuantities(Object.fromEntries(combined.map((item) => [item.productId, savedQuantities[item.productId] || 1])));
        }
      } catch {
        if (active) {
          setItems(guestItems);
          const savedQuantities = getWishlistQuantities();
          setQuantities(Object.fromEntries(guestItems.map((item) => [item.productId, savedQuantities[item.productId] || 1])));
        }
      } finally {
        if (active) setLoadingItems(false);
      }
    };

    setLoadingItems(true);
    void loadItems();
    return () => { active = false; };
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (user?.name || user?.phone) {
      setForm((current) => ({
        ...current,
        customerName: current.customerName || user.name || "",
        phone: current.phone || user.phone || "",
      }));
    }
  }, [user?.name, user?.phone]);

  const productTotal = useMemo(
    () => items.reduce((total, item) => total + Number(item.product.salePrice ?? item.product.price) * (quantities[item.productId] || 1), 0),
    [items, quantities],
  );
  const freeDelivery = settings.freeDeliveryActive && (
    settings.freeDeliveryMode === "ALL" || items.length > 0 && items.every((item) => item.product.freeDelivery)
  );
  const deliveryFee = freeDelivery ? 0 : area === "INSIDE_DHAKA"
    ? Number(settings.insideDhakaDeliveryFee ?? 70)
    : area === "OUTSIDE_DHAKA"
      ? Number(settings.outsideDhakaDeliveryFee ?? 130)
      : 0;
  const total = productTotal + deliveryFee;

  const removeItem = async (item: WishlistItem) => {
    if (removingItemId) return;
    setRemovingItemId(item.id);
    try {
      if (item.id.startsWith("guest:")) {
        removeGuestWishlistItem(item.id);
      } else {
        await Axios.delete(`/wishlist/product/${item.productId}`, { withCredentials: true });
      }
      removeWishlistQuantity(item.productId);
      setItems((current) => current.filter((saved) => saved.id !== item.id));
      notifyWishlistChanged();
    } catch {
      toast.error("Wishlist থেকে পণ্যটি সরানো যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setRemovingItemId(null);
    }
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!items.length || submitting || success) return;
    if (!freeDelivery && !area) {
      toast.error("ডেলিভারি এলাকা নির্বাচন করুন");
      return;
    }

    setSubmitting(true);
    try {
      const response = await Axios.post("/orders", {
        customerName: form.customerName,
        phone: form.phone,
        address: form.address,
        channel: "COD",
        deliveryArea: freeDelivery ? "NATIONWIDE_FREE" : area,
        items: items.map((item) => ({ productId: item.productId, quantity: quantities[item.productId] || 1 })),
      });
      const data = response.data?.data;
      setSuccess(data?.orderNumber
        ? `আপনার একসাথে ${items.length}টি পণ্যের অর্ডার গ্রহণ করা হয়েছে। অর্ডার নম্বর: ${data.orderNumber}`
        : "আপনার অর্ডারটি গ্রহণ করা হয়েছে। অর্ডার নিশ্চিত করতে আমরা ফোন করব।");
      toast.success("আপনার অর্ডারটি গ্রহণ করা হয়েছে");
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "অর্ডার জমা হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-secondary/70 hover:text-primary">
        <ArrowLeft className="size-4" /> কেনাকাটায় ফিরে যান
      </Link>
      <section className="rounded-2xl border border-primary/20 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-6 flex items-start gap-3 border-b border-secondary/10 pb-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary"><ShoppingBag className="size-5" /></span>
          <div><h1 className="text-xl font-bold text-secondary sm:text-2xl">Wishlist-এর পণ্য একসাথে অর্ডার</h1><p className="mt-1 text-sm text-secondary/65">{items.length.toLocaleString("bn-BD")}টি পণ্য · একটিই অর্ডার · পণ্য হাতে পেয়ে টাকা পরিশোধ</p></div>
        </div>

        {loadingItems ? (
          <div className="flex min-h-40 items-center justify-center text-secondary/60"><Loader2 className="mr-2 size-5 animate-spin" /> Wishlist লোড হচ্ছে...</div>
        ) : items.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-8 text-center"><p className="font-semibold text-secondary">Wishlist-এ কোনো পণ্য নেই</p><Link href="/products" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white">পণ্য দেখুন</Link></div>
        ) : (
          <form onSubmit={submitOrder} className="space-y-6">
            <div className="space-y-3">
              {items.map((item) => {
                const price = Number(item.product.salePrice ?? item.product.price);
                const quantity = quantities[item.productId] || 1;
                return (
                  <article key={item.id} className="flex gap-3 rounded-xl border border-secondary/10 p-3 sm:gap-4 sm:p-4">
                    <Link href={`/product/${item.product.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-slate-50 sm:size-24">
                      <Image src={getImageUrl(item.product.thumbnail)} alt={item.product.name} fill sizes="96px" className="object-cover" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${item.product.slug}`} className="line-clamp-2 text-sm font-semibold text-secondary hover:text-primary sm:text-base">{item.product.name}</Link>
                      <p className="mt-1 text-xs text-secondary/55">{item.product.sku}</p>
                      <p className="mt-2 font-bold text-primary">{money(price)}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                      <button type="button" onClick={() => void removeItem(item)} disabled={removingItemId === item.id} aria-label={`${item.product.name} সরান`} className="cursor-pointer rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"><Trash2 className="size-4" /></button>
                      <div className="text-right"><span className="mb-1 block text-xs text-secondary/60">পরিমাণ</span><QuantityControl quantity={quantity} onChange={(next) => { setWishlistQuantity(item.productId, next); setQuantities((current) => ({ ...current, [item.productId]: next })); }} disabled={submitting || Boolean(success)} /></div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="grid gap-4 border-t border-secondary/10 pt-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-secondary">আপনার নাম <span className="text-red-600">*</span><input required autoComplete="name" value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} placeholder="আপনার পুরো নাম" className="mt-2 h-12 w-full rounded-xl border border-secondary/20 px-4 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
              <label className="text-sm font-semibold text-secondary">মোবাইল নম্বর <span className="text-red-600">*</span><input required autoComplete="tel" inputMode="tel" pattern="(\+?88)?01[3-9][0-9]{8}" maxLength={14} title="সঠিক বাংলাদেশি মোবাইল নম্বর দিন" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="01XXXXXXXXX" className="mt-2 h-12 w-full rounded-xl border border-secondary/20 px-4 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
            </div>

            {freeDelivery ? (
              <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-accent p-4"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="font-bold text-secondary">সারা বাংলাদেশে হোম ডেলিভারি চার্জ একদম ফ্রি!</p><p className="mt-1 text-sm text-secondary/70">এই অর্ডারের পণ্যগুলোতে ফ্রি ডেলিভারি প্রযোজ্য।</p></div></div>
            ) : (
              <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold text-secondary">ডেলিভারি এলাকা <span className="text-red-600">*</span></legend>
                <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 transition ${area === "INSIDE_DHAKA" ? "border-primary bg-accent ring-1 ring-primary" : "border-secondary/20 hover:border-primary/40"}`}><span className="flex items-center gap-3"><input required type="radio" name="wishlist-delivery-area" checked={area === "INSIDE_DHAKA"} onChange={() => setArea("INSIDE_DHAKA")} className="size-4 accent-primary" />ঢাকার ভেতরে</span><span className="font-semibold">{money(Number(settings.insideDhakaDeliveryFee ?? 70))}</span></label>
                <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 transition ${area === "OUTSIDE_DHAKA" ? "border-primary bg-accent ring-1 ring-primary" : "border-secondary/20 hover:border-primary/40"}`}><span className="flex items-center gap-3"><input required type="radio" name="wishlist-delivery-area" checked={area === "OUTSIDE_DHAKA"} onChange={() => setArea("OUTSIDE_DHAKA")} className="size-4 accent-primary" />ঢাকার বাইরে</span><span className="font-semibold">{money(Number(settings.outsideDhakaDeliveryFee ?? 130))}</span></label>
              </fieldset>
            )}

            <label className="block text-sm font-semibold text-secondary">সম্পূর্ণ ঠিকানা <span className="text-red-600">*</span><textarea required minLength={8} autoComplete="street-address" rows={3} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="বাসা/ফ্ল্যাট, রোড, এলাকা, থানা ও জেলা" className="mt-2 w-full rounded-xl border border-secondary/20 px-4 py-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>

            <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-secondary/75"><span>পণ্যের মূল্য ({items.length}টি পণ্য)</span><span>{money(productTotal)}</span></div>
              <div className="flex justify-between text-secondary/75"><span>ডেলিভারি চার্জ</span><span>{freeDelivery ? <span className="font-semibold text-primary">ফ্রি</span> : area ? money(deliveryFee) : "এলাকা বাছাই করুন"}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-secondary"><span>সর্বমোট টাকা</span><span>{money(total)}</span></div>
            </div>
            {success && <p role="status" className="rounded-xl bg-accent p-4 text-sm font-semibold leading-6 text-secondary"><Check className="mr-2 inline size-4 text-primary" />{success}</p>}
            <p className="rounded-xl bg-accent/70 p-3 text-sm leading-6 text-secondary">কোনো অগ্রিম পেমেন্ট লাগবে না। পণ্য হাতে পাওয়ার পর সব পণ্যের মোট টাকা পরিশোধ করবেন।</p>
            <button type="submit" disabled={submitting || !items.length || Boolean(success)} className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />}{success ? "অর্ডার গ্রহণ করা হয়েছে" : submitting ? "অর্ডার জমা হচ্ছে..." : "সবগুলো পণ্যের অর্ডার নিশ্চিত করুন"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
