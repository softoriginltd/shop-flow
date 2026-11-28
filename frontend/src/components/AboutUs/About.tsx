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
              Shop Flow-এ আমরা গ্যাজেট, ইলেকট্রনিকস, ফ্যাশন ও দৈনন্দিন ব্যবহারের
              পণ্য সহজে খুঁজে অর্ডার করার অভিজ্ঞতা দিতে কাজ করি। পণ্যের তথ্য,
              নির্ভরযোগ্য সেবা এবং সহজ ক্যাশ অন ডেলিভারি—এই তিনটিকে আমরা গুরুত্ব দিই।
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
                গ্রাহকদের কাছে সঠিক পণ্যের তথ্য পৌঁছে দেওয়া, অর্ডার প্রক্রিয়া
                সহজ রাখা এবং কেনাকাটার প্রতিটি ধাপে সহায়তা করা।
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
                Shop Flow-কে বাংলাদেশের একটি বিশ্বস্ত অনলাইন শপ হিসেবে গড়ে
                তোলা, যেখানে গ্রাহকরা স্বচ্ছ তথ্য ও সহজ সেবায় আস্থা রাখতে পারেন।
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
