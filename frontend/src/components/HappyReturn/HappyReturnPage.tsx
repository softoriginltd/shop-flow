"use client";

import React from "react";
import {
  AlertTriangle,
  Clock,
  FileCheck2,
  Mail,
  PackageCheck,
  RefreshCw,
} from "lucide-react";

const HappyReturnPage = () => {
  const policies = [
    {
      icon: <PackageCheck className="h-6 w-6 text-primary" />,
      title: "১. রিটার্ন পলিসি",
      description:
        "আমাদের সব পণ্য আপনার ছবি বা ডিজাইন অনুযায়ী কাস্টম-মেড করা হয়। তাই সাধারণভাবে কাস্টমাইজড পণ্য ফেরত নেওয়া হয় না। তবে পণ্যটি ক্ষতিগ্রস্ত অবস্থায় পৌঁছালে অথবা আমাদের কারণে কোনো উৎপাদনজনিত ত্রুটি থাকলে, এর সম্পূর্ণ দায়িত্ব আমরা নেব।",
    },
    {
      icon: <AlertTriangle className="h-6 w-6 text-primary" />,
      title: "২. কখন রিটার্ন বা রিপ্লেসমেন্ট প্রযোজ্য",
      description:
        "আমাদের ভুলের কারণে ভুল পণ্য অথবা ত্রুটিপূর্ণ পণ্য ডেলিভারি হলে আপনি বিনামূল্যে রিপ্লেসমেন্ট পাবেন। পণ্য হাতে পাওয়ার পর ভালোভাবে পরীক্ষা করে সমস্যাটি আমাদের জানাবেন।",
    },
    {
      icon: <Clock className="h-6 w-6 text-primary" />,
      title: "৩. অভিযোগ জানানোর সময়সীমা",
      description:
        "পণ্য গ্রহণের ১০ দিনের মধ্যে সমস্যাটি জানাতে হবে। এই সময়ের মধ্যে অভিযোগের সঙ্গে পণ্যের ত্রুটি বা ক্ষতির পরিষ্কার ছবি/ভিডিও প্রমাণ হিসেবে পাঠাতে হবে।",
    },
    {
      icon: <FileCheck2 className="h-6 w-6 text-primary" />,
      title: "৪. রিফান্ড ও এক্সচেঞ্জ",
      description:
        "আমাদের ভুলে ভুল বা ত্রুটিপূর্ণ পণ্য পাঠানো হলে, যাচাই শেষে আমরা বিনামূল্যে সঠিক পণ্যটি রিপ্লেস করে দেব। কাস্টমারের পছন্দ পরিবর্তন, ভুল তথ্য দেওয়া বা ডিজাইন অনুমোদনের পর পরিবর্তনের কারণে রিটার্ন বা রিফান্ড প্রযোজ্য হবে না।",
    },
    {
      icon: <RefreshCw className="h-6 w-6 text-primary" />,
      title: "৫. রিপ্লেসমেন্ট প্রক্রিয়া",
      description:
        "অভিযোগ পাওয়ার পর আমাদের টিম তথ্য ও প্রমাণ যাচাই করবে। সমস্যা আমাদের কারণে হয়েছে নিশ্চিত হলে রিপ্লেসমেন্টের পরবর্তী ধাপ এবং আনুমানিক সময় আপনাকে জানিয়ে দেওয়া হবে।",
    },
  ];

  return (
    <div className="min-h-screen bg-background px-4 py-12 text-foreground sm:px-6 lg:px-8">
      <div className="container mx-auto space-y-10">
        <div className="grid grid-cols-1 gap-6">
          {policies.map((item) => (
            <div key={item.title} className="p-6">
              <div className="flex items-start space-x-4">
                <div className="shrink-0 rounded-lg bg-primary/10 p-2">
                  {item.icon}
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-semibold text-foreground">
                    {item.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {item.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-primary/20 bg-secondary p-6 text-secondary-foreground shadow-inner">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-lg font-bold text-accent">
                রিটার্ন বা রিপ্লেসমেন্ট নিয়ে সাহায্য দরকার?
              </h3>
              <p className="text-xs text-secondary-foreground/80 sm:text-sm">
                অর্ডার নম্বর এবং সমস্যার ছবি/ভিডিওসহ আমাদের সাথে যোগাযোগ করুন।
              </p>
            </div>
            <a
              href="mailto:contact@perfectgiftsstation.com"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Mail className="h-4 w-4" />
              সাপোর্টে যোগাযোগ করুন
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HappyReturnPage;
