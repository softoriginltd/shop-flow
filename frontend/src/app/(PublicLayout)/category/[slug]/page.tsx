import type { Metadata } from "next";
import ProductsClient from "@/app/(PublicLayout)/products/ProductsClient";
import { siteUrl } from "@/lib/site-url";

type Category = {
  name?: string;
  slug?: string;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
};
type CategoryResponse = { data?: Category };
type RouteProps = { params: Promise<{ slug: string }> };

async function getCategory(slug: string): Promise<Category | null> {
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/+$/, "");
  if (!apiUrl) return null;

  try {
    const response = await fetch(
      `${apiUrl}/categories/slug/${encodeURIComponent(slug)}`,
      { next: { revalidate: 3600 } },
    );
    if (!response.ok) return null;
    const result = (await response.json()) as CategoryResponse;
    return result.data ?? null;
  } catch {
    return null;
  }
}

const cleanText = (value: string) =>
  value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  const name = category?.name || slug.replaceAll("-", " ");
  const title = category?.metaTitle || `${name} পণ্য`;
  const description = cleanText(
    category?.metaDescription || category?.description ||
      `Shop Flow-এ ${name} বিভাগের পণ্য দেখুন এবং সারা বাংলাদেশে হোম ডেলিভারিতে অর্ডার করুন।`,
  );
  const canonical = `/category/${encodeURIComponent(slug)}`;
  const image = `${siteUrl}/assets/logo/shopflow-logo.png`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      siteName: "Shop Flow",
      title,
      description,
      url: `${siteUrl}${canonical}`,
      images: [{ url: image, alt: "Shop Flow" }],
    },
    twitter: { card: "summary", title, description, images: [image] },
  };
}

export default async function CategoryRoute({ params }: RouteProps) {
  const { slug } = await params;
  return <ProductsClient categorySlug={slug} />;
}
