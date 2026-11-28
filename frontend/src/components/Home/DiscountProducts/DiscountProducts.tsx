"use client";

import Link from "next/link";
import { Percent } from "lucide-react";
import ProductCard from "../ProductCard";
import { HomeProductSkeleton, useHomeProducts } from "../productData";
import CenteredProductGrid from "@/components/Share/CenteredProductGrid/CenteredProductGrid";

export default function DiscountProducts() {
  const { products: loadedProducts, loading } = useHomeProducts("discount");
  const products = loadedProducts.slice(0, 8);

  return (
    <section className="py-5 md:py-7">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className=" flex flex-col justify-center items-center gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--brand-secondary)] sm:text-3xl">
            ধামাকা <span className="text-primary">ডিসকাউন্ট প্রডাক্টস</span>
          </h2>
          <p>সেরা দামে পছন্দের পণ্য, থাকছে আকর্ষণীয় ছাড়!</p>
        </div>
        <div className="mb-8 flex flex-col justify-end border-b border-gray-200 pb-4 md:flex-row items-center md:items-end">
          <Link
            href="/products?discounted=true"
            className="mt-4 text-lg font-semibold text-primary md:mt-0"
          >
            সব অফার দেখুন →
          </Link>
        </div>

        {loading ? <HomeProductSkeleton count={4} /> : <CenteredProductGrid>
          {products.map((product) => {
            return (
              <div key={product.id}>
                <ProductCard product={product} />
              </div>
            );
          })}
        </CenteredProductGrid>}
      </div>
    </section>
  );
}
