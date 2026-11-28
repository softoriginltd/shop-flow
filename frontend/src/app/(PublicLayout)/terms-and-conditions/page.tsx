
import TermsAndConditionsPage from "@/components/TermsAndConditions/TermsAndConditionsPage";
import React from "react";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "শর্তাবলি",
  "Shop Flow ওয়েবসাইট ব্যবহার এবং অর্ডার করার প্রযোজ্য শর্তাবলি পড়ুন।",
  "/terms-and-conditions",
);

const TermsAndConditions = () => {
  return (
    <div>
     
      <TermsAndConditionsPage></TermsAndConditionsPage>
    </div>
  );
};

export default TermsAndConditions;
