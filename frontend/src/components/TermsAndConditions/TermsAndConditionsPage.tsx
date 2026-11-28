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
        "অর্ডার কনফার্ম করার পর আমাদের কাস্টমার সাপোর্ট টিম আপনার সাথে যোগাযোগ করে ডিজাইন এবং অর্ডারের বিস্তারিত তথ্য নিশ্চিত করবে। আপনার চূড়ান্ত অনুমোদনের (Final Approval) পরেই প্রোডাক্টের প্রোডাকশন কাজ শুরু করা হবে।",
    },
    {
      icon: <Truck className="w-6 h-6 text-primary" />,
      title: "২. ডেলিভারি সময়সীমা (Delivery Timeline)",
      description:
        "আমরা সাধারণতঃ ৩ থেকে ৭ কর্মদিবসের (Business Days) মধ্যে পণ্য ডেলিভারি করে থাকি। প্রোডাক্টের ধরন এবং ডেলিভারি লোকেশনের ওপর সময় কিছুটা নির্ভর করতে পারে। সমগ্র বাংলাদেশে আমাদের ডেলিভারি সেবা চালু রয়েছে।",
    },
    {
      icon: <XCircle className="w-6 h-6 text-primary" />,
      title: "৩. অর্ডার বাতিলকরণ নীতিমালা (Cancellation Policy)",
      description:
        "যেহেতু এটি একটি কাস্টমাইজড প্রোডাক্ট, তাই প্রোডাকশন প্রসেস বা আপনার ডিজাইন প্রিন্টিং শুরু হয়ে যাওয়ার পর কোনো অবস্থাতেই অর্ডার বাতিল (Cancel) করা সম্ভব নয়।",
    },
    {
      icon: <CreditCard className="w-6 h-6 text-primary" />,
      title: "৪. পেমেন্ট নিয়মাবলী (Payment Terms)",
      description:
        "কাস্টমাইজড অর্ডার প্রসেস শুরু করার জন্য প্রযোজ্য ক্ষেত্রে অগ্রিম পেমেন্ট বা আংশিক পেমেন্ট করতে হতে পারে। বাকি টাকা ক্যাশ অন ডেলিভারি (COD) বা অনলাইন পেমেন্ট গেটওয়ের মাধ্যমে পরিশোধ করা যাবে।",
    },
    {
      icon: <RotateCcw className="w-6 h-6 text-primary" />,
      title: "৫. রিটার্ন ও রিফান্ড নীতি (Return & Refund)",
      description:
        "প্রোডাক্ট ডেলিভারি পাওয়ার পর যদি কোনো প্রিন্টিং ভুল, ক্ষতিগ্রস্ত বা ভুল পণ্য পান, তবে ডেলিভারির ২৪ ঘণ্টার মধ্যে আমাদের সাথে যোগাযোগ করুন। সঠিক প্রমাণ সাপেক্ষে আমরা বিনামূল্যে রিপ্লেসমেন্ট প্রদান করব।",
    },
    {
      icon: <ShieldAlert className="w-6 h-6 text-primary" />,
      title: "৬. স্বত্বাধিকার ও সীমাবদ্ধতা (Limitation of Liability)",
      description:
        "কাস্টমার কর্তৃক প্রদান করা ছবির কোয়ালিটি বা রেজুলেশনের ওপর চূড়ান্ত প্রিন্ট আউটপুট নির্ভর করে। তাই সর্বোচ্চ ভালো আউটপুটের জন্য এইচডি (HD) কোয়ালিটির ছবি আপলোড করার পরামর্শ দেওয়া হচ্ছে।",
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
              href="mailto:contact@perfectgiftsstation.com"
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
