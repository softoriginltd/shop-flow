"use client";

import Link from "next/link";
import ProductCard from "../ProductCard";
import { HomeProductSkeleton, useHomeProducts } from "../productData";
import CenteredProductGrid from "@/components/Share/CenteredProductGrid/CenteredProductGrid";

export default function BestSeller() {
  const { products: loadedProducts, loading } = useHomeProducts("best");
  const products = loadedProducts.slice(0, 8);

  return (
    <section className="mx-auto container px-4 py-2 pb-2 md:py-5 md:pb-7 sm:px-6 ">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-bold text-secondary sm:text-4xl">
          সবচেয়ে <span className="text-primary">জনপ্রিয়</span>
        </h2>

        <p className="mx-auto mt-4  text-sm text-gray-700 sm:text-lg">
          Shop Flow-এর জনপ্রিয় পণ্যগুলো দেখে নিন।
        </p>
      </div>

      {loading ? <HomeProductSkeleton count={4} /> : <CenteredProductGrid>
        {products.map((product) => {
          return (
            <div key={product.id}>
              <ProductCard product={product} badge="BEST SELLER" showRating />
            </div>
          );
        })}
      </CenteredProductGrid>}

      <div className="mt-10 md:mb-0 mb-3 text-center">
        <Link
          href="/products?isFeatured=true"
          className="inline-flex rounded-lg bg-secondary px-4 w-fit md:px-8 py-3 text-base font-semibold text-white shadow-md transition-colors hover:bg-primary/80"
        >
          সব বেস্ট সেলার প্রোডাক্ট দেখুন
        </Link>
      </div>
    </section>
  );
}
