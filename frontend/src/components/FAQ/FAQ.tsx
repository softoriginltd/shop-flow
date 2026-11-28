"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, HelpCircle, MessageCircleQuestion } from "lucide-react";

type FaqItem = {
  question: string;
  answer: string;
};

const faqData: FaqItem[] = [
  {
    question: "Shop Flow থেকে আমি কীভাবে অর্ডার করব?",
    answer:
      "আমাদের ওয়েবসাইট থেকে আপনার পছন্দসই গ্যাজেট, গিফ্ট আইটেম বা অ্যাকসেসরিজ সিলেক্ট করে 'Buy Now' বাটনে ক্লিক করুন। এরপর আপনার নাম, ঠিকানা ও ফোন নম্বর দিয়ে সহজ কয়েকটি স্টেপে অর্ডার সম্পন্ন করুন।",
  },
  {
    question: "ডেলিভারি চার্জ কত এবং হাতে পেতে কতদিন সময় লাগবে?",
    answer:
      "ঢাকার ভেতরে ডেলিভারি সময় সাধারণত ১-২ কার্যদিবস এবং ঢাকার বাইরে ২-৪ কার্যদিবস। ডেলিভারি চার্জ অর্ডার কনফার্মেশনের সময় এলাকা অনুযায়ী নির্ধারিত হবে।",
  },
  {
    question: "ক্যাশ অন ডেলিভারি (COD) কি আছে?",
    answer:
      "হ্যাঁ, আমরা সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা প্রদান করি। অর্থাৎ পণ্য হাতে পেয়ে চেক করে পেমেন্ট করতে পারবেন। এছাড়া বিকাশ, নগদ, রকেট বা কার্ডের মাধ্যমেও অগ্রিম পেমেন্ট করা সম্ভব।",
  },
  {
    question: "পণ্য নষ্ট বা ভুল প্রোডাক্ট পেলে রিটার্ন/এক্সচেঞ্জ করার উপায় কী?",
    answer:
      "ডেলিভারির সময় প্রোডাক্টে কোনো ত্রুটি থাকলে সাথে সাথে ডেলিভারিম্যানের সামনে আমাদের জানান অথবা কাস্টমার সার্ভিসে যোগাযোগ করুন। আমরা ২৪-৪৮ ঘণ্টার মধ্যে বিনামূল্যে প্রোডাক্ট এক্সচেঞ্জ বা রিটার্ন প্রসেস করে দেব।",
  },
  {
    question: "আপনাদের প্রোডাক্টগুলোতে কি কোনো ওয়ারেন্টি আছে?",
    answer:
      "জি, আমাদের অধিকাংশ ইলেকট্রনিক গ্যাজেট ও অ্যাকসেসরিজে নির্দিষ্ট মেয়াদের শপ ওয়ারেন্টি বা অফিশিয়াল ব্র্যান্ড ওয়ারেন্টি দেওয়া থাকে। বিস্তারিত তথ্যের জন্য প্রতিটি প্রোডাক্টের বিবরণ দেখুন।",
  },
  {
    question: "কারো জন্য গিফ্ট হিসেবে পাঠাতে চাইলে স্পেশাল প্যাকেজিং বা মেসেজ নোট যুক্ত করা যাবে?",
    answer:
      "অবশ্যই! আপনার প্রিয়জনের জন্য উপহার পাঠাতে চাইলে অর্ডার করার সময় নোট প্রদান করুন। আমরা সুন্দর গিফ্ট র‍্যাপিং এবং আপনার কাস্টম নোট যুক্ত করে পার্সেল পৌঁছে দেব।",
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleAccordion = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-7 md:py-5 md:pb-10 ">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
          <h2 className="mt-4 text-2xl sm:text-4xl font-extrabold text-[var(--brand-secondary)] tracking-tight">
            প্রশ্ন ও উত্তর <span className="text-primary">(FAQ)</span>
          </h2>
          <p className="mt-3 text-sm sm:text-lg text-gray-700">
            আপনার মনে থাকা সাধারণ প্রশ্নগুলোর উত্তর একপলকে দেখে নিন
          </p>
        </div>

        {/* Accordion Layout */}
        <div className="mx-auto grid gap-4 md:gap-5">
          {faqData.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`rounded-2xl border transition-all duration-300 transform hover:-translate-y-1 ${
                  isOpen
                    ? "border-[var(--brand-primary)]/40 bg-white shadow-xl shadow-[var(--brand-primary)]/10 ring-1 ring-[var(--brand-primary)]/20"
                    : "border-gray-200/80 bg-white/80 hover:border-[var(--brand-primary)]/30 hover:bg-white hover:shadow-lg hover:shadow-purple-500/5"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(index)}
                  className="w-full cursor-pointer flex items-center justify-between p-5 md:p-6 text-left transition-colors group"
                >
                  <span className="flex items-center gap-3.5 pr-4 text-base md:text-lg font-bold text-[var(--brand-secondary)] group-hover:text-[var(--brand-primary)] transition-colors duration-200">
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                        isOpen
                          ? "bg-[var(--brand-primary)] text-white"
                          : "bg-purple-50 text-[var(--brand-primary)] group-hover:bg-[var(--brand-primary)] group-hover:text-white"
                      }`}
                    >
                      <MessageCircleQuestion className="w-4 h-4" />
                    </span>
                    {item.question}
                  </span>

                  {/* Plus / Minus Indicator */}
                  <div
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                      isOpen
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white rotate-180"
                        : "border-gray-200 text-gray-500 group-hover:border-[var(--brand-primary)] group-hover:text-[var(--brand-primary)]"
                    }`}
                  >
                    {isOpen ? (
                      <Minus className="w-4 h-4" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-6 pt-1 md:px-6 md:pb-6 text-sm md:text-base text-gray-600 leading-relaxed border-t border-gray-100/60 ml-11">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQ;