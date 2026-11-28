import PrivacyPolicyPage from "@/components/PrivacyPolicy/PrivacyPolicyPage";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import React from "react";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "প্রাইভেসি পলিসি",
  "Shop Flow কীভাবে আপনার ব্যক্তিগত তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখে তা জানুন।",
  "/privacy-policy",
);

const PrivacyPolicy = () => {
  return (
    <div>
      {/* Header Section */}
      <CommonBanner
        title="প্রাইভেসি পলিসি"
        description=" আপনার বিশ্বাস আমাদের কাছে সবচেয়ে গুরুত্বপূর্ণ। জানুন আমরা কীভাবে
            আপনার ব্যক্তিগত তথ্য ও ছবি সুরক্ষিত রাখি এবং মুছে ফেলি।"
      ></CommonBanner>
      <PrivacyPolicyPage></PrivacyPolicyPage>
    </div>
  );
};

export default PrivacyPolicy;
