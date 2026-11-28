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
      "পছন্দের পণ্যের পাতায় ক্যাশ অন ডেলিভারি ফর্মে নাম, সচল মোবাইল নম্বর, ডেলিভারি এলাকা ও সম্পূর্ণ ঠিকানা দিন। মোট টাকা দেখে অর্ডার কনফার্ম করুন।",
  },
  {
    question: "ডেলিভারি চার্জ কত এবং হাতে পেতে কতদিন সময় লাগবে?",
    answer:
      "ডেলিভারি চার্জ ঢাকার ভেতর ও বাইরের জন্য আলাদা; অর্ডার ফর্মে নির্বাচিত এলাকার চার্জ ও সর্বমোট টাকা দেখা যাবে। নির্দিষ্ট পণ্যে ফ্রি ডেলিভারি চালু থাকলে ফর্মে তা দেখাবে।",
  },
  {
    question: "পণ্য হাতে পেয়ে টাকা দেওয়ার সুবিধা আছে?",
    answer:
      "জি। পণ্য হাতে পাওয়ার সময় অর্ডারের সর্বমোট টাকা পরিশোধ করবেন। ওয়েবসাইটের অর্ডার ফর্মে কোনো অগ্রিম টাকা দিতে হবে না।",
  },
  {
    question: "পণ্য নষ্ট বা ভুল প্রোডাক্ট পেলে রিটার্ন/এক্সচেঞ্জ করার উপায় কী?",
    answer:
      "রিটার্ন বা রিপ্লেসমেন্টের শর্ত পণ্যের ধরন ও সমস্যার ওপর নির্ভর করে। পণ্য হাতে পাওয়ার পর সমস্যা থাকলে অর্ডার নম্বরসহ Shop Flow-এর সঙ্গে যোগাযোগ করুন।",
  },
  {
    question: "আপনাদের প্রোডাক্টগুলোতে কি কোনো ওয়ারেন্টি আছে?",
    answer:
      "ওয়ারেন্টি থাকলে তার ধরন ও মেয়াদ সংশ্লিষ্ট পণ্যের বিবরণে উল্লেখ থাকবে। অর্ডারের আগে পণ্যের তথ্য দেখে নিন।",
  },
  {
    question: "অর্ডার কনফার্ম করার পর কী হবে?",
    answer:
      "অর্ডারটি Shop Flow-এর অর্ডার তালিকায় যুক্ত হবে। অর্ডারের তথ্য নিশ্চিত করতে আমাদের প্রতিনিধি আপনার দেওয়া মোবাইল নম্বরে যোগাযোগ করতে পারেন। অর্ডারের অবস্থা জানতে অর্ডার নম্বরটি সংরক্ষণ করুন।",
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
