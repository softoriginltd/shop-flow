import FAQ from "@/components/FAQ/FAQ";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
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
