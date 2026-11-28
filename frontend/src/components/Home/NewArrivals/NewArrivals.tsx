"use client";

import Link from "next/link";
import ProductCard from "../ProductCard";
import { HomeProductSkeleton, useHomeProducts } from "../productData";
import CenteredProductGrid from "@/components/Share/CenteredProductGrid/CenteredProductGrid";

export default function NewArrivals() {
  const { products: loadedProducts, loading } = useHomeProducts("new");
  const products = loadedProducts.slice(0, 8);

  return (
    <section className="mx-auto container px-4 py-2 md:pb-15 md:pt-7 sm:px-6">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-bold text-secondary sm:text-4xl">
          নতুন <span className="text-primary">কালেকশন</span>
        </h2>

        <p className="mx-auto mt-4  text-sm text-gray-700 sm:text-lg">
          Shop Flow-এ আসা নতুন পণ্যগুলো দেখে নিন।
        </p>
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

      <div className="mt-10 mb-3 md:mb-0 text-center">
        <Link
          href="/products?isNewArrival=true"
          className="inline-flex rounded-lg bg-secondary px-5 w-fit md:px-10 py-3 text-base font-semibold text-white shadow-md transition-colors hover:bg-secondary/90"
        >
          সব নতুন প্রোডাক্ট দেখুন
        </Link>
      </div>
    </section>
  );
}
