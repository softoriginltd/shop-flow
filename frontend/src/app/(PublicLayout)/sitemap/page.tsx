import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";

type SitemapProduct = { name: string; slug: string };
type SitemapCategory = { name: string; slug: string };
type SitemapApiResponse<T> = { data?: { items?: T[] } };

export const metadata: Metadata = createPageMetadata(
  "সাইটম্যাপ",
  "Shop Flow-এর গুরুত্বপূর্ণ পেজ, পণ্য ও ক্যাটাগরির তালিকা দেখুন।",
  "/sitemap",
);

async function getSitemapItems<T>(path: string): Promise<T[]> {
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/+$/, "");
  if (!apiUrl) return [];

  try {
    const response = await fetch(`${apiUrl}${path}`, {
      next: { revalidate: 3600 },
    });
    if (!response.ok) return [];
    const result = (await response.json()) as SitemapApiResponse<T>;
    return result.data?.items ?? [];
  } catch {
    return [];
  }
}

const pages = [
  ["হোম", "/"],
  ["সব পণ্য", "/products"],
  ["আমাদের সম্পর্কে", "/about-us"],
  ["যোগাযোগ", "/contact"],
  ["সচরাচর জিজ্ঞাসা", "/faq"],
  ["কীভাবে অর্ডার করবেন", "/how-to-order"],
  ["রিটার্ন নীতি", "/policy/happy-return"],
  ["প্রাইভেসি পলিসি", "/privacy-policy"],
  ["শর্তাবলি", "/terms-and-conditions"],
];

export default async function SitemapPage() {
  const [categories, products] = await Promise.all([
    getSitemapItems<SitemapCategory>("/categories?status=ACTIVE&flat=true&limit=100"),
    getSitemapItems<SitemapProduct>("/products?status=PUBLISHED&limit=100"),
  ]);

  return (
    <main className="container mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold text-primary">SHOP FLOW</p>
        <h1 className="mt-2 text-3xl font-bold text-secondary">সাইটম্যাপ</h1>
        <p className="mt-2 text-sm text-secondary/65">
          Shop Flow-এর গুরুত্বপূর্ণ পেজ, ক্যাটাগরি ও পণ্যের লিংক এক জায়গায়।
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-secondary/10 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-secondary">গুরুত্বপূর্ণ পেজ</h2>
          <ul className="space-y-3">
            {pages.map(([label, href]) => (
              <li key={href}>
                <Link className="text-sm text-secondary hover:text-primary" href={href}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-secondary/10 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-secondary">পণ্যের ক্যাটাগরি</h2>
          {categories.length ? (
            <ul className="space-y-3">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link className="text-sm text-secondary hover:text-primary" href={`/category/${encodeURIComponent(category.slug)}`}>
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-secondary/60">কোনো ক্যাটাগরি পাওয়া যায়নি।</p>
          )}
        </section>

        <section className="rounded-2xl border border-secondary/10 bg-white p-5 shadow-sm md:col-span-2">
          <h2 className="mb-4 text-lg font-bold text-secondary">পণ্য</h2>
          {products.length ? (
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <li key={product.slug}>
                  <Link className="text-sm text-secondary hover:text-primary" href={`/product/${encodeURIComponent(product.slug)}`}>
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-secondary/60">কোনো পণ্য পাওয়া যায়নি।</p>
          )}
        </section>
      </div>
    </main>
  );
}
