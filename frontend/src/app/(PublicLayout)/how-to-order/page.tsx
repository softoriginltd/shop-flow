import HowToOrderPage from "@/components/HowToOrder/HowToOrderPage";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import React from "react";

const HowToOrder = () => {
  return (
    <div>
      <CommonBanner
        title="কীভাবে অর্ডার করবেন"
        description="আপনার পছন্দের কাস্টম গিফট অর্ডার করার সহজ ধাপগুলো জেনে নিন।"
      />
      <HowToOrderPage />
    </div>
  );
};

export default HowToOrder;
