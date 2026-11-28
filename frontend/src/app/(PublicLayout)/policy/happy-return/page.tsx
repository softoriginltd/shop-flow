import HappyReturnPage from "@/components/HappyReturn/HappyReturnPage";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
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
