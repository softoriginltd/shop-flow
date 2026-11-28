"use client";

import { useEffect, useState } from "react";
import Axios from "@/hooks/useAxios";

export type HomeProduct = {
  id: string | number;
  name: string;
  slug: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: string;
  rating: number;
  reviews: number;
  sales: number;
  stockStatus?: "AVAILABLE" | "LOW_STOCK" | "OUT_OF_STOCK" | "COMING_SOON";
  hasVariants?: boolean;
  shortDescription?: string | null;
};

type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice?: number | null;
  discountValue?: number | null;
  viewCount?: number;
  stockStatus?: HomeProduct["stockStatus"];
  hasVariants?: boolean;
  shortDescription?: string | null;
  category?: { name?: string; slug?: string } | null;
  thumbnail?: { url?: string | null } | null;
  images?: Array<{ url?: string | null }>;
};

const resolveImage = (url?: string | null) => {
  if (!url) return "/assets/banner/banner1.png";
  if (/^https?:\/\//i.test(url)) return url;
  const server = process.env.NEXT_PUBLIC_SERVER_URL?.replace(/\/api\/v1\/?$/, "") || "http://localhost:5000";
  return `${server}${url.startsWith("/") ? "" : "/"}${url}`;
};

export const mapApiProduct = (product: ApiProduct): HomeProduct => {
  const price = Number(product.salePrice ?? product.price) || 0;
  const regularPrice = Number(product.price) || price;
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price,
    originalPrice: regularPrice > price ? regularPrice : undefined,
    image: resolveImage(product.thumbnail?.url || product.images?.[0]?.url),
    category: product.category?.name || product.category?.slug || "All",
    rating: 0,
    reviews: 0,
    sales: Number(product.viewCount || 0) || 0,
    stockStatus: product.stockStatus,
    hasVariants: product.hasVariants,
    shortDescription: product.shortDescription,
  };
};

type ProductMode = "new" | "best" | "discount" | "trending";

export const useHomeProducts = (mode: ProductMode) => {
  const [products, setProducts] = useState<HomeProduct[]>([]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ status: "PUBLISHED", limit: "100" });
    if (mode === "new") params.set("isNewArrival", "true");
    if (mode === "best") params.set("isFeatured", "true");
    if (mode === "trending") params.set("isTrending", "true");
    if (mode !== "discount") params.set("sortBy", mode === "new" ? "newest" : "price_high");

    Axios.get<{ data?: { items?: ApiProduct[] } }>(`/products?${params.toString()}`)
      .then(({ data }) => {
        const items = data.data?.items || [];
        const mapped = items
          .filter((item) => mode !== "discount" || item.salePrice !== null || item.discountValue !== null)
          .map(mapApiProduct);
        if (active) setProducts(mapped);
      })
      .catch(() => {
        if (active) setProducts([]);
      });

    return () => {
      active = false;
    };
  }, [mode]);

  return products;
};


