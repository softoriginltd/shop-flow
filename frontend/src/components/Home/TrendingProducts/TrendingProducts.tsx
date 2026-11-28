"use client";

import { Flame } from "lucide-react";
import ProductCard from "../ProductCard";
import { HomeProductSkeleton, useHomeProducts } from "../productData";
import CenteredProductGrid from "@/components/Share/CenteredProductGrid/CenteredProductGrid";

export default function TrendingProducts() {
  const { products, loading } = useHomeProducts("trending");
  const visibleProducts = products.slice(0, 8);

  return (
    <section className="container mx-auto px-4 py-2 md:py-7">
      {/* Centered Title Header */}
      <div className="mb-10 text-center">
        <h2 className="mt-0 text-xl md:text-3xl font-bold text-[var(--brand-secondary)]">
          সবচেয়ে জনপ্রিয় <span className="text-primary">উপহার সামগ্রী</span>
        </h2>
      </div>

      {/* Product Grid */}
      {loading ? <HomeProductSkeleton count={4} /> : <CenteredProductGrid>
        {visibleProducts.map((product) => (
          <div key={product.id}>
            <ProductCard product={product} />
          </div>
        ))}
      </CenteredProductGrid>}
    </section>
  );
}
