"use client";

import React from "react";
import {
  ShieldCheck,
  Lock,
  Eye,
  Trash2,
  Clock,
  UserCheck,
  FileText,
  Mail,
} from "lucide-react";

const PrivacyPolicyPage = () => {
  const lastUpdated = "আগস্ট ২০২৬";

  const policies = [
    {
      icon: <Lock className="w-6 h-6 text-primary" />,
      title: "১. তথ্য সংগ্রহ ও গোপনীয়তা (Data Collection)",
      description:
        "অর্ডার করার সময় আপনার প্রদান করা তথ্য—যেমন ছবি, পূর্ণ নাম, ঠিকানা এবং যোগাযোগের বিবরণ সম্পূর্ণ গোপন রাখা হবে। আপনার কাস্টমাইজড প্রোডাক্ট তৈরি ও ডেলিভারি নিশ্চিত করতে যতটুকু তথ্য প্রয়োজন, আমরা কেবল ততটুকুই গ্রহণ করি।",
    },
    {
      icon: <Eye className="w-6 h-6 text-primary" />,
      title: "২. ছবি ও ফাইলের ব্যবহার (Photo Usage)",
      description:
        "আপনার আপলোড করা ছবি শুধুমাত্র আপনার কাঙ্ক্ষিত প্রোডাক্ট তৈরি বা প্রিন্ট করার কাজে ব্যবহার করা হবে। আমরা প্রতিশ্রুতি দিচ্ছি যে আপনার কোনো ছবি বা ফাইল কোনো অবস্থাতেই অন্য কোনো তৃতীয় পক্ষের সাথে শেয়ার, বিক্রি বা প্রকাশ করা হবে না।",
    },
    {
      icon: <Trash2 className="w-6 h-6 text-primary" />,
      title: "৩. স্থায়ী তথ্য মুছে ফেলা (Data Erasure)",
      description:
        "আমরা আপনার গোপনীয়তা ও তথ্যের নিরাপত্তাকে সর্বোচ্চ প্রাধান্য দিই। অর্ডার সম্পূর্ণ এবং সফলভাবে ডেলিভারি হওয়ার পর, কাস্টমারের আপলোড করা সমস্ত ব্যক্তিগত ছবি ও তথ্য আমাদের সিস্টেম থেকে ৩ দিনের মধ্যে স্থায়ীভাবে (Permanently) মুছে ফেলা হয়।",
    },
    {
      icon: <Clock className="w-6 h-6 text-primary" />,
      title: "৪. তথ্যের সুরক্ষা (Information Security)",
      description:
        "আমাদের সার্ভারে আপনার তথ্য মুছে ফেলার আগ পর্যন্ত তা যেন কোনো অনাকাঙ্ক্ষিত বা অনাধিকারপ্রবেশের (Unauthorized Access) শিকার না হয়, তার জন্য আমরা আধুনিক ও কঠোর ডিজিটাল নিরাপত্তা ব্যবস্থা প্রয়োগ করে থাকি।",
    },
    {
      icon: <UserCheck className="w-6 h-6 text-primary" />,
      title: "৫. তৃতীয় পক্ষের সাথে তথ্য আদান-প্রদান (Third-Party Sharing)",
      description:
        "আমরা কোনো কাস্টমারের ব্যক্তিগত তথ্য কেনাবেচা বা ভাড়া দিই না। শুধুমাত্র আপনার পার্সেলটি ঠিকঠাক পৌঁছে দেওয়ার জন্য প্রয়োজনীয় ন্যূনতম তথ্য (নাম, ঠিকানা ও ফোন নম্বর) আমাদের বিশ্বস্ত কুরিয়ার পার্টনারের সাথে শেয়ার করা হয়।",
    },
    {
      icon: <FileText className="w-6 h-6 text-primary" />,
      title: "৬. নীতিমালার পরিবর্তন (Policy Updates)",
      description:
        "যেকোনো সময় আমাদের প্রাইভেসি পলিসিতে সংশোধন বা পরিমার্জন করার অধিকার আমরা সংরক্ষণ করি। যেকোনো পরিবর্তনের পর তা সাথে সাথে এই পেজে আপডেট করে দেওয়া হবে।",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8">
      <div className="container mx-auto space-y-10">
        {/* Policies Content Section */}
        <div className="grid grid-cols-1 gap-6">
          {policies.map((item, index) => (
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

        {/* Support Banner Section */}
        <div className="p-6 rounded-xl bg-secondary text-secondary-foreground border border-primary/20 shadow-inner">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-lg font-bold text-accent">
                গোপনীয়তা নিয়ে কোনো প্রশ্ন আছে?
              </h3>
              <p className="text-xs sm:text-sm text-secondary-foreground/80">
                আপনার তথ্য বা ছবি সংক্রান্ত যেকোনো প্রশ্ন কিংবা দ্রুত তথ্য মুছে
                ফেলার অনুরোধের জন্য আমাদের সাথে যোগাযোগ করুন।
              </p>
            </div>
            <a
              href="mailto:contact@perfectgiftsstation.com"
              className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
            >
              <Mail className="w-4 h-4" />
              সাপোর্টে যোগাযোগ করুন
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
