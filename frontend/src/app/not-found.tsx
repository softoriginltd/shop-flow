import Link from "next/link";
import { ArrowLeft, House, Search } from "lucide-react";
import SiteLogo from "@/components/Share/SiteLogo";

export default function NotFound() {
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-accent px-4 py-12 sm:px-6">
      <section className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-secondary/10 bg-white shadow-xl shadow-secondary/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full border-[32px] border-primary/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full border-[28px] border-secondary/5"
        />

        <div className="relative flex justify-center border-b border-secondary/10 px-6 py-5 sm:justify-start sm:px-10">
          <Link href="/" aria-label="Go to homepage" className="inline-flex">
            <SiteLogo
              width={180}
              height={72}
              priority
              className="h-12 w-auto object-contain sm:h-14"
            />
          </Link>
        </div>

        <div className="relative grid items-center gap-8 px-6 py-10 sm:px-10 sm:py-14 md:grid-cols-[0.9fr_1.1fr] md:gap-12">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="flex items-center gap-3">
              <span className="h-px w-10 bg-primary" />
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary">
                Error 404
              </p>
              <span className="h-px w-10 bg-primary" />
            </div>
            <p className="mt-3 text-[clamp(6rem,18vw,11rem)] font-black leading-[0.85] tracking-[-0.08em] text-secondary">
              4<span className="text-primary">0</span>4
            </p>
            <div className="mt-5 flex items-center gap-2 rounded-full border border-primary/15 bg-accent px-4 py-2 text-sm font-semibold text-secondary">
              <Search className="size-4 text-primary" />
              Page not found
            </div>
          </div>

          <div className="mx-auto max-w-lg text-center md:mx-0 md:text-left">
            <p className="text-sm font-semibold text-primary">Oops! ভুল ঠিকানা</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight text-secondary sm:text-4xl">
              এই পৃষ্ঠাটি খুঁজে পাওয়া যায়নি
            </h1>
            <p className="mt-4 text-sm leading-7 text-secondary/70 sm:text-base">
              লিংকটি হয়তো বদলে গেছে, অথবা পৃষ্ঠাটি আর এখানে নেই। আপনি হোমপেজে
              ফিরে যেতে পারেন কিংবা সব পণ্য দেখে নিতে পারেন।
            </p>

            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row md:justify-start">
              <Link
                href="/"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <House className="size-4" />
                হোমে ফিরে যান
              </Link>
              <Link
                href="/products"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-secondary/15 bg-white px-5 text-sm font-semibold text-secondary transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                সব পণ্য দেখুন
                <ArrowLeft className="size-4 rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
