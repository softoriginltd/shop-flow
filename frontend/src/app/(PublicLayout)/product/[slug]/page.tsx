import type { Metadata } from "next";
import ProductDetailsClient from "./ProductDetailsClient";
import { siteUrl } from "@/lib/site-url";

type Product = {
  name: string;
  slug: string;
  sku?: string | null;
  price: number;
  salePrice?: number | null;
  stock?: number;
  stockStatus?: string;
  description?: string | null;
  shortDescription?: string | null;
  thumbnail?: { url?: string | null } | null;
  images?: { url?: string | null }[];
  brand?: { name?: string | null } | null;
};

type ProductSearchResponse = { data?: { items?: Product[] } };
type RouteProps = { params: Promise<{ slug: string }> };

async function getProduct(slug: string): Promise<Product | null> {
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/+$/, "");
  if (!apiUrl) return null;

  try {
    const response = await fetch(
      `${apiUrl}/products?status=PUBLISHED&search=${encodeURIComponent(slug)}&page=1&limit=100`,
      { next: { revalidate: 300 } },
    );
    if (!response.ok) return null;
    const result = (await response.json()) as ProductSearchResponse;
    return result.data?.items?.find((product) => product.slug === slug) ?? null;
  } catch {
    return null;
  }
}

const plainText = (value: string) =>
  value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);

const absoluteImageUrl = (url: string) => {
  try {
    if (/^https?:\/\//i.test(url)) return url;
    const publicAssetOrigin = url.startsWith("/assets/") ? siteUrl : undefined;
    const serverOrigin = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/api\/v1\/?$/, "");
    return new URL(url, publicAssetOrigin || serverOrigin || siteUrl).toString();
  } catch {
    return undefined;
  }
};

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  const canonical = `/product/${encodeURIComponent(slug)}`;
  if (!product) {
    return {
      title: "পণ্য",
      alternates: { canonical },
    };
  }

  const description = plainText(
    product.shortDescription || product.description ||
      `${product.name} Shop Flow থেকে অর্ডার করুন। সারা বাংলাদেশে হোম ডেলিভারি সুবিধা।`,
  );
  const image = absoluteImageUrl(
    product.thumbnail?.url || product.images?.[0]?.url || "/assets/logo/shopflow-logo.png",
  );

  return {
    title: product.name,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      url: canonical,
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductPage({ params }: RouteProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  const schema = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: plainText(product.shortDescription || product.description || ""),
        sku: product.sku || undefined,
        brand: product.brand?.name
          ? { "@type": "Brand", name: product.brand.name }
          : undefined,
        image: [product.thumbnail?.url, ...(product.images ?? []).map((image) => image.url)]
          .filter((url): url is string => Boolean(url))
          .map(absoluteImageUrl)
          .filter((url): url is string => Boolean(url)),
        offers: {
          "@type": "Offer",
          url: `${siteUrl}/product/${encodeURIComponent(slug)}`,
          priceCurrency: "BDT",
          price: Number(product.salePrice ?? product.price),
          availability:
            product.stockStatus?.toLowerCase().includes("out") || product.stock === 0
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
          seller: { "@type": "Organization", name: "Shop Flow" },
        },
      }
    : null;

  return (
    <>
      {schema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <ProductDetailsClient />
    </>
  );
}
