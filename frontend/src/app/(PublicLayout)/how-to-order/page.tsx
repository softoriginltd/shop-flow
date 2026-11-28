import HowToOrderPage from "@/components/HowToOrder/HowToOrderPage";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "কীভাবে অর্ডার করবেন",
  "Shop Flow ওয়েবসাইট, WhatsApp বা Messenger দিয়ে পণ্য অর্ডার করার নিয়ম জানুন।",
  "/how-to-order",
);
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
