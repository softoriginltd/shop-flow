"use client";

import React from "react";
import { motion } from "framer-motion";
import { Target, Eye } from "lucide-react";
import Brands from "../Home/Brands/Brands";

const About = () => {
  return (
    <section className="py-2 md:py-5">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* ================= 1. ABOUT US SECTION ================= */}
        <div>
          <div className="text-center max-w-2xl mx-auto mb-10">
            {/* <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--brand-secondary)] mb-3">
              আমাদের সম্পর্কে (About Us)
            </h2> */}
            <p className="text-gray-600 text-sm mt-3 leading-relaxed">
              পারফেক্ট গিফটস স্টেশন একঝাঁক তরুণ ও ডেডিকেটেড টিম মেম্বারদের নিয়ে
              পথ চলা শুরু করে। আমাদের মূল লক্ষ্য কাস্টমারদের প্রতিটি আবেগ ও
              স্মৃতিকে সততার সাথে সুন্দর সুন্দর উপহারে রূপান্তর করা।
            </p>
          </div>

          {/* Mission & Vision Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              whileHover={{ y: -4 }}
              className="p-6 rounded-2xl bg-white border border-gray-100 shadow-sm"
            >
              <div className="w-12 h-12 rounded-xl bg-[var(--brand-primary)] text-white flex items-center justify-center mb-4">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[var(--brand-secondary)] mb-2">
                Our Mission
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                গ্রাহকদের আপোষহীন প্রিমিয়াম কোয়ালিটি পণ্য সরবরাহ করা এবং তাদের
                ছবি ও তথ্যের ১০০% প্রাইভেসি বা গোপনীয়তা নিশ্চিত করা।
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="p-6 rounded-2xl bg-white border border-gray-100 shadow-sm"
            >
              <div className="w-12 h-12 rounded-xl bg-[var(--brand-secondary)] text-white flex items-center justify-center mb-4">
                <Eye className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[var(--brand-secondary)] mb-2">
                Our Vision
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                বাংলাদেশের এক নম্বর কাস্টমাইজড গিফট প্ল্যাটফর্ম হিসেবে নিজেদের
                প্রতিষ্ঠিত করা, যেখানে কাস্টমাররা চোখ বন্ধ করে আস্থা রাখতে
                পারেন।
              </p>
            </motion.div>
          </div>
        </div>
      </div>
      <div className="my-7">
        <Brands></Brands>
      </div>
    </section>
  );
};

export default About;
