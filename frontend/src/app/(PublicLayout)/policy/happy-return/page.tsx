import HappyReturnPage from "@/components/HappyReturn/HappyReturnPage";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "রিটার্ন ও রিফান্ড নীতি",
  "Shop Flow-এর পণ্য ফেরত, পরিবর্তন ও রিফান্ডের নিয়মাবলি পড়ুন।",
  "/policy/happy-return",
);
import React from "react";

const HappyReturn = () => {
  return (
    <div>
      <CommonBanner
        title="হ্যাপি রিটার্ন"
        description="আমাদের ভুলে পণ্য ক্ষতিগ্রস্ত বা ত্রুটিপূর্ণ হলে কীভাবে রিপ্লেসমেন্ট পাবেন, তা জেনে নিন।"
      />
      <HappyReturnPage />
    </div>
  );
};

export default HappyReturn;
