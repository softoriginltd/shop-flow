import About from "@/components/AboutUs/About";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import React from "react";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "আমাদের সম্পর্কে",
  "Shop Flow বাংলাদেশের একটি অনলাইন শপিং প্ল্যাটফর্ম। আমাদের পণ্য, সেবা ও গ্রাহক সহায়তা সম্পর্কে জানুন।",
  "/about-us",
);

const AboutUs = () => {
  return (
    <div>
      <CommonBanner
        title="আমাদের সম্পর্কে"
        description="আমাদের মূল লক্ষ্য কাস্টমারদের প্রতিটি আবেগ ও স্মৃতিকে সততার সাথে সুন্দর সুন্দর উপহারে রূপান্তর করা।"
      ></CommonBanner>
      <About></About>
    </div>
  );
};

export default AboutUs;
