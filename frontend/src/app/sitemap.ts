import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

type Product = { slug?: string; updatedAt?: string | Date };
type ProductListResponse = {
  data?: {
    items?: Product[];
    meta?: { totalPage?: number };
  };
};
type Category = { slug?: string };
type CategoryListResponse = {
  data?: {
    items?: Category[];
    meta?: { totalPage?: number };
  };
};

const staticRoutes = [
  "",
  "/products",
  "/sitemap",
  "/about-us",
  "/contact",
  "/faq",
  "/how-to-order",
  "/privacy-policy",
  "/terms-and-conditions",
  "/policy/happy-return",
];

async function getPublishedProducts(): Promise<Product[]> {
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/+$/, "");
  if (!apiUrl) return [];

  const products: Product[] = [];
  try {
    const firstResponse = await fetch(
      `${apiUrl}/products?status=PUBLISHED&page=1&limit=100`,
      { next: { revalidate: 3600 } },
    );
    if (!firstResponse.ok) return products;

    const firstPage = (await firstResponse.json()) as ProductListResponse;
    products.push(...(firstPage.data?.items ?? []));
    const totalPages = Math.min(firstPage.data?.meta?.totalPage ?? 1, 500);

    for (let page = 2; page <= totalPages; page += 1) {
      const response = await fetch(
        `${apiUrl}/products?status=PUBLISHED&page=${page}&limit=100`,
        { next: { revalidate: 3600 } },
      );
      if (!response.ok) break;
      const result = (await response.json()) as ProductListResponse;
      products.push(...(result.data?.items ?? []));
    }
  } catch {
    // Keep the static pages available in the sitemap if the product API is offline.
  }
  return products;
}

async function getActiveCategorySlugs(): Promise<string[]> {
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/+$/, "");
  if (!apiUrl) return [];

  try {
    const slugs: string[] = [];
    const firstResponse = await fetch(
      `${apiUrl}/categories?status=ACTIVE&flat=true&page=1&limit=100`,
      { next: { revalidate: 3600 } },
    );
    if (!firstResponse.ok) return slugs;

    const firstPage = (await firstResponse.json()) as CategoryListResponse;
    slugs.push(...(firstPage.data?.items ?? []).flatMap((category) => category.slug ? [category.slug] : []));
    const totalPages = Math.min(firstPage.data?.meta?.totalPage ?? 1, 500);

    for (let page = 2; page <= totalPages; page += 1) {
      const response = await fetch(
        `${apiUrl}/categories?status=ACTIVE&flat=true&page=${page}&limit=100`,
        { next: { revalidate: 3600 } },
      );
      if (!response.ok) break;
      const result = (await response.json()) as CategoryListResponse;
      slugs.push(...(result.data?.items ?? []).flatMap((category) => category.slug ? [category.slug] : []));
    }
    return slugs;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" || route === "/products" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/products" ? 0.9 : 0.6,
  }));
  const products = await getPublishedProducts();
  const categorySlugs = await getActiveCategorySlugs();

  return [
    ...routes,
    ...categorySlugs.map((slug) => ({
      url: `${siteUrl}/category/${encodeURIComponent(slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products
      .filter((product): product is Product & { slug: string } => Boolean(product.slug))
      .map((product) => ({
        url: `${siteUrl}/product/${encodeURIComponent(product.slug)}`,
        ...(product.updatedAt ? { lastModified: new Date(product.updatedAt) } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
  ];
}
