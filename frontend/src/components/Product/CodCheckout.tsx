"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import Axios from "@/hooks/useAxios";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import QuantityControl from "@/components/Product/QuantityControl";

type Props = {
  product: { id: string; name: string; price: number; freeDelivery?: boolean; variantId?: string; variantName?: string; options?: Record<string, string> };
};

const money = (amount: number) => `৳${amount.toLocaleString("en-BD")}`;

export default function CodCheckout({ product }: Props) {
  const [area, setArea] = useState<"INSIDE_DHAKA" | "OUTSIDE_DHAKA" | "">("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ customerName: "", phone: "", address: "" });
  const settings = useSiteSettings();
  const insideFee = Number(settings.insideDhakaDeliveryFee ?? 70);
  const outsideFee = Number(settings.outsideDhakaDeliveryFee ?? 130);
  const isFreeDelivery = settings.freeDeliveryActive && (settings.freeDeliveryMode === "ALL" || product.freeDelivery === true);
  const fee = isFreeDelivery ? 0 : area === "INSIDE_DHAKA" ? insideFee : area === "OUTSIDE_DHAKA" ? outsideFee : 0;
  const subtotal = useMemo(() => product.price * quantity, [product.price, quantity]);
  const total = subtotal + fee;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFreeDelivery && !area) {
      toast.error("ডেলিভারি এলাকা নির্বাচন করুন");
      return;
    }
    setLoading(true);
    try {
      const message = [product.variantName ? `ভ্যারিয়েন্ট: ${product.variantName}` : "", ...Object.entries(product.options ?? {}).map(([key, value]) => `${key}: ${value}`)].filter(Boolean).join("\n");
      const response = await Axios.post("/orders", {
        customerName: form.customerName,
        phone: form.phone,
        address: form.address,
        channel: "COD",
        deliveryArea: isFreeDelivery ? "NATIONWIDE_FREE" : area,
        items: [{ productId: product.id, ...(product.variantId ? { variantId: product.variantId } : {}), quantity }],
        ...(message ? { message } : {}),
      });
      const data = response.data?.data;
      const orderNumber = data?.orderNumber;
      setSuccess(orderNumber ? `অর্ডারটি গ্রহণ করা হয়েছে। অর্ডার নম্বর: ${orderNumber}` : "অর্ডারটি গ্রহণ করা হয়েছে। আমরা ফোন করে নিশ্চিত করব।");
      setForm({ customerName: "", phone: "", address: "" });
      toast.success("আপনার অর্ডারটি গ্রহণ করা হয়েছে");
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "অর্ডার জমা হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="cod-checkout" className="mt-6 scroll-mt-24 rounded-2xl border border-primary/25 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary"><ShieldCheck className="size-6" /></span>
        <div><h2 className="text-lg font-bold text-secondary">পণ্য হাতে পেয়ে টাকা পরিশোধে অর্ডার করুন</h2><p className="mt-1 text-sm leading-6 text-secondary/70">কোনো অগ্রিম টাকা লাগবে না। পণ্য হাতে পেয়ে ডেলিভারি প্রতিনিধিকে পরিশোধ করবেন। অর্ডার নিশ্চিত করতে আমরা ফোন করব।</p></div>
      </div>
      {success && <div role="status" className="mb-4 rounded-xl bg-accent p-3 text-sm font-semibold text-secondary"><Check className="mr-2 inline size-4" />{success}</div>}
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-secondary/10 p-4">
          <div><p className="text-sm font-semibold text-secondary">পরিমাণ</p><p className="mt-1 text-xs text-secondary/60">সর্বোচ্চ ৯৯টি</p></div>
          <QuantityControl quantity={quantity} onChange={setQuantity} disabled={loading || Boolean(success)} />
        </div>
        <label className="block text-sm font-semibold text-secondary">আপনার নাম <span className="text-red-600">*</span><input required autoComplete="name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="আপনার পুরো নাম" className="mt-2 h-12 w-full rounded-xl border border-secondary/20 px-4 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
        <label className="block text-sm font-semibold text-secondary">মোবাইল নম্বর <span className="text-red-600">*</span><input required autoComplete="tel" inputMode="tel" pattern="(\+?88)?01[3-9][0-9]{8}" title="সঠিক বাংলাদেশি মোবাইল নম্বর দিন, যেমন 01XXXXXXXXX" maxLength={14} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01XXXXXXXXX" className="mt-2 h-12 w-full rounded-xl border border-secondary/20 px-4 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
        {isFreeDelivery ? (
          <div className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-accent p-4 sm:p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-sm"><ShieldCheck className="size-5" /></span>
            <div><p className="font-bold text-secondary">সারা বাংলাদেশে হোম ডেলিভারি চার্জ একদম ফ্রি!</p><p className="mt-1 text-sm leading-5 text-secondary/80">এই পণ্যে কোনো ডেলিভারি চার্জ লাগবে না। পণ্য হাতে পেয়ে শুধু পণ্যের মূল্য পরিশোধ করুন।</p></div>
          </div>
        ) : (
          <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold text-secondary">ডেলিভারি এলাকা <span className="text-red-600">*</span></legend><label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${area === "INSIDE_DHAKA" ? "border-primary bg-accent ring-1 ring-primary" : "border-secondary/20 hover:border-primary/50"}`}><input required type="radio" name="deliveryArea" value="INSIDE_DHAKA" checked={area === "INSIDE_DHAKA"} onChange={() => setArea("INSIDE_DHAKA")} className="size-5 accent-primary" /><span className="flex flex-1 items-center justify-between gap-3"><span className="font-medium text-secondary">ঢাকার ভেতরে</span><span className="font-semibold text-secondary">ডেলিভারি চার্জ {money(insideFee)}</span></span></label><label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${area === "OUTSIDE_DHAKA" ? "border-primary bg-accent ring-1 ring-primary" : "border-secondary/20 hover:border-primary/50"}`}><input required type="radio" name="deliveryArea" value="OUTSIDE_DHAKA" checked={area === "OUTSIDE_DHAKA"} onChange={() => setArea("OUTSIDE_DHAKA")} className="size-5 accent-primary" /><span className="flex flex-1 items-center justify-between gap-3"><span className="font-medium text-secondary">ঢাকার বাইরে</span><span className="font-semibold text-secondary">ডেলিভারি চার্জ {money(outsideFee)}</span></span></label></fieldset>
        )}
        <label className="block text-sm font-semibold text-secondary">সম্পূর্ণ ঠিকানা <span className="text-red-600">*</span><textarea required minLength={8} autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="বাসা/ফ্ল্যাট, রোড, এলাকা, থানা ও জেলা" rows={3} className="mt-2 w-full rounded-xl border border-secondary/20 px-4 py-3 font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" /></label>
        <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm"><div className="flex justify-between text-secondary/80"><span>পণ্যের মূল্য × {quantity}</span><span>{money(subtotal)}</span></div><div className="flex justify-between text-secondary/80"><span>ডেলিভারি চার্জ</span><span>{isFreeDelivery ? <span className="font-semibold text-primary">ফ্রি</span> : area ? money(fee) : "এলাকা বাছাই করুন"}</span></div><div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-secondary"><span>সর্বমোট চার্জ</span><span>{money(total)}</span></div></div>
        <p className="rounded-xl bg-accent p-3 text-sm leading-6 text-secondary">কোনো অগ্রিম পেমেন্ট লাগবে না। পণ্য হাতে পাওয়ার পর মোট {money(total)} পরিশোধ করবেন।</p>
        <button type="submit" disabled={loading} className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60">{loading ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />}{loading ? "অর্ডার জমা হচ্ছে..." : "অর্ডার নিশ্চিত করুন · পণ্য পেয়ে টাকা দিন"}</button>
      </form>
    </section>
  );
}
