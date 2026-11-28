import ProductsClient from "./ProductsClient";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "সব পণ্য",
  "Shop Flow-এর গ্যাজেট, ইলেকট্রনিক্স, ফ্যাশন ও দৈনন্দিন প্রয়োজনীয় পণ্যের সংগ্রহ দেখুন।",
  "/products",
);

export default function ProductsPage() {
  return <ProductsClient />;
}
