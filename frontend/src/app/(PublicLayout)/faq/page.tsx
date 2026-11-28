import FAQ from "@/components/FAQ/FAQ";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "সাধারণ জিজ্ঞাসা",
  "Shop Flow-তে অর্ডার, পেমেন্ট, ক্যাশ অন ডেলিভারি, শিপিং ও রিটার্ন বিষয়ে সাধারণ প্রশ্নের উত্তর দেখুন।",
  "/faq",
);
import React from "react";

const FrequentlyAskedQuestions = () => {
  return (
    <div>
      <CommonBanner
        title="সচরাচর জিজ্ঞাসা"
        description="অর্ডার, কাস্টমাইজেশন, পেমেন্ট ও ডেলিভারি সম্পর্কে সাধারণ প্রশ্নগুলোর উত্তর এখানে পাবেন।"
      />
      <FAQ />
    </div>
  );
};

export default FrequentlyAskedQuestions;
