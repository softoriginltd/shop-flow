"use client";

import React from "react";
import CommonBanner from "@/components/Share/CommonBanner/CommonBanner";
import {
  FileText,
  PhoneCall,
  Truck,
  XCircle,
  CreditCard,
  RotateCcw,
  ShieldAlert,
  HelpCircle,
  Mail,
} from "lucide-react";

const TermsAndConditionsPage = () => {
  const lastUpdated = "আগস্ট ২০২৬";

  const termsList = [
    {
      icon: <PhoneCall className="w-6 h-6 text-primary" />,
      title: "১. অর্ডার নীতিমালা (Order Policy)",
      description:
        "পণ্যের পাতার ক্যাশ অন ডেলিভারি ফর্মে সঠিক নাম, সচল মোবাইল নম্বর, এলাকা ও পূর্ণ ঠিকানা দিয়ে অর্ডার কনফার্ম করুন। অর্ডার নিশ্চিত করতে Shop Flow-এর প্রতিনিধি আপনার সঙ্গে যোগাযোগ করতে পারেন।",
    },
    {
      icon: <Truck className="w-6 h-6 text-primary" />,
      title: "২. ডেলিভারি সময়সীমা (Delivery Timeline)",
      description:
        "ডেলিভারির সময় পণ্য ও ঠিকানার ওপর নির্ভর করতে পারে। অর্ডারের সময় নির্বাচিত এলাকার ডেলিভারি চার্জ এবং সর্বমোট টাকা ফর্মে দেখানো হবে।",
    },
    {
      icon: <XCircle className="w-6 h-6 text-primary" />,
      title: "৩. অর্ডার বাতিলকরণ নীতিমালা (Cancellation Policy)",
      description:
        "অর্ডার বাতিল বা পরিবর্তনের প্রয়োজন হলে যত দ্রুত সম্ভব Shop Flow-এর সঙ্গে যোগাযোগ করুন। অর্ডার প্রক্রিয়ার অবস্থা অনুযায়ী অনুরোধটি বিবেচনা করা হবে।",
    },
    {
      icon: <CreditCard className="w-6 h-6 text-primary" />,
      title: "৪. পেমেন্ট নিয়মাবলী (Payment Terms)",
      description:
        "ওয়েবসাইটে পণ্যের পাতার অর্ডার ক্যাশ অন ডেলিভারিতে নেওয়া হয়। ফর্মে দেখানো পণ্যমূল্য ও প্রযোজ্য ডেলিভারি চার্জসহ সর্বমোট টাকা পণ্য হাতে পাওয়ার সময় পরিশোধ করবেন।",
    },
    {
      icon: <RotateCcw className="w-6 h-6 text-primary" />,
      title: "৫. রিটার্ন ও রিফান্ড নীতি (Return & Refund)",
      description:
        "ভুল বা ক্ষতিগ্রস্ত পণ্য পেলে অর্ডার নম্বরসহ Shop Flow-এর সঙ্গে যোগাযোগ করুন। যাচাইয়ের পর প্রযোজ্য রিটার্ন বা রিপ্লেসমেন্টের পরবর্তী ধাপ জানানো হবে।",
    },
    {
      icon: <ShieldAlert className="w-6 h-6 text-primary" />,
      title: "৬. স্বত্বাধিকার ও সীমাবদ্ধতা (Limitation of Liability)",
      description:
        "পণ্যের মূল্য, বিবরণ, ওয়ারেন্টি এবং প্রযোজ্য অফার পণ্য পাতায় দেওয়া তথ্য অনুযায়ী নির্ধারিত হবে। অর্ডার কনফার্ম করার আগে তথ্যগুলো যাচাই করে নিন।",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground pb-12">
      {/* Banner Component */}
      <CommonBanner
        title="শর্তাবলী ও সেবাসমূহ"
        description="আমাদের সেবা গ্রহণের পূর্বে নিয়মাবলী ও শর্তাবলি ভালোভাবে পড়ে নিন।"
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-10">
        {/* Terms List Cards */}
        <div className="grid grid-cols-1 gap-6">
          {termsList.map((item, index) => (
            <div key={index} className="p-6 ">
              <div className="flex items-start space-x-4">
                <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                  {item.icon}
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-semibold text-foreground">
                    {item.title}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                    {item.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Contact / Help Banner */}
        <div className="p-6 rounded-xl bg-secondary text-secondary-foreground border border-primary/20 shadow-inner">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-lg font-bold text-accent">
                কোনো বিষয়ে স্পষ্টতার প্রয়োজন?
              </h3>
              <p className="text-xs sm:text-sm text-secondary-foreground/80">
                অর্ডার বা শর্তাবলী সম্পর্কিত যেকোনো জিজ্ঞাসায় আমাদের কাস্টমার
                কেয়ারের সাথে সরাসরি যোগাযোগ করুন।
              </p>
            </div>
            <a
              href="/contact"
              className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity text-sm"
            >
              <Mail className="w-4 h-4" />
              যোগাযোগ করুন
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditionsPage;
