import HowToOrderPage from "@/components/HowToOrder/HowToOrderPage";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import React from "react";

const HowToOrder = () => {
  return (
    <div>
      <CommonBanner
        title="কীভাবে অর্ডার করবেন"
        description="ওয়েবসাইট, WhatsApp বা Messenger—আপনার সুবিধামতো Shop Flow-এ অর্ডার করুন।"
      />
      <HowToOrderPage />
    </div>
  );
};

export default HowToOrder;
