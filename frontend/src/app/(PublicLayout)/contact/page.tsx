import Contact from "@/components/Contact/Contact";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import React from "react";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata(
  "যোগাযোগ করুন",
  "Shop Flow-তে পণ্য, অর্ডার, ডেলিভারি বা সহায়তা বিষয়ে যোগাযোগ করুন।",
  "/contact",
);

const ContactUs = () => {
  return (
    <div>
      <CommonBanner
        title="যোগাযোগ করুন"
        description="আপনার যেকোনো প্রশ্ন, প্রয়োজন বা বিশেষ অনুরোধ নিয়ে আমাদের সাথে যোগাযোগ করুন। আপনার প্রিয় মানুষদের জন্য বিশেষ মুহূর্তগুলোকে আরও স্মরণীয় করে তুলতে আমরা সবসময় আন্তরিকভাবে আপনার পাশে আছি।"
      ></CommonBanner>
      <Contact></Contact>
    </div>
  );
};

export default ContactUs;
