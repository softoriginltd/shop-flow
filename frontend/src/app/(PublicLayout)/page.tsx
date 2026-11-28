import Contact from "@/components/Contact/Contact";
import FAQ from "@/components/FAQ/FAQ";
import BestSeller from "@/components/Home/BestSeller/BestSeller";
import Brands from "@/components/Home/Brands/Brands";
import Categories from "@/components/Home/Categories/Categories";
import DiscountProducts from "@/components/Home/DiscountProducts/DiscountProducts";
import HeroBanner from "@/components/Home/HeroBanner";
import NewArrivals from "@/components/Home/NewArrivals/NewArrivals";
import TrendingProducts from "@/components/Home/TrendingProducts/TrendingProducts";
import Testimonials from "@/components/Testimonials/Testimonials";
import WhyChooseUs from "@/components/WhyChooseUs/WhyChooseUs";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "Shop Flow | অনলাইন শপিং বাংলাদেশ",
  "Shop Flow থেকে গ্যাজেট, ইলেকট্রনিক্স, ফ্যাশন ও প্রয়োজনীয় পণ্য অর্ডার করুন। সারা বাংলাদেশে হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি সুবিধা।",
  "/",
);

export default function Home() {
  return (
    <div>
      <div className="bg-[var(--brand-accent)]!">
        <HeroBanner></HeroBanner>
        <Categories></Categories>
        <NewArrivals></NewArrivals>
        <BestSeller></BestSeller>
        <DiscountProducts></DiscountProducts>
        <TrendingProducts></TrendingProducts>
        <FAQ></FAQ>
        <WhyChooseUs></WhyChooseUs>
        <Testimonials></Testimonials>
        <Brands></Brands>
      </div>
    </div>
  );
}
