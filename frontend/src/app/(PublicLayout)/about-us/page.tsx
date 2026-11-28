import About from "@/components/AboutUs/About";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import React from "react";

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
