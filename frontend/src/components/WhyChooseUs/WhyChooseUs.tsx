"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Truck,
  ShieldCheck,
  Gift,
  Headphones,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";

const features = [
  {
    id: 1,
    icon: ShieldCheck,
    title: "পণ্যের বিস্তারিত তথ্য",
    description:
      "প্রতিটি পণ্যের পাতায় মূল্য, বিবরণ ও প্রযোজ্য ওয়ারেন্টির তথ্য দেখে নিন।",
  },
  {
    id: 2,
    icon: Gift,
    title: "বেছে নেওয়ার মতো নানা পণ্য",
    description:
      "গ্যাজেট, ইলেকট্রনিকস, ফ্যাশন ও দৈনন্দিন ব্যবহারের পণ্য এক জায়গায় খুঁজে নিন।",
  },
  {
    id: 3,
    icon: Truck,
    title: "দ্রুত ও নিরাপদ ডেলিভারি",
    description:
      "ডেলিভারি এলাকা অনুযায়ী চার্জ দেখে ক্যাশ অন ডেলিভারিতে অর্ডার করুন।",
  },
  {
    id: 4,
    icon: Headphones,
    title: "অর্ডারে সহায়তা",
    description:
      "পণ্য বা অর্ডার সম্পর্কে জানতে Shop Flow-এর যোগাযোগ পাতায় আমাদের সঙ্গে কথা বলুন।",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="relative overflow-hidden py-5 md:py-7">
      <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto mb-8 text-center md:mb-10">
          <h2 className="text-2xl font-extrabold text-[var(--brand-secondary)] sm:text-3xl">
            কেন কেনাকাটায়{" "}
            <span className="text-primary">Shop Flow বেছে নেবেন?</span>
          </h2>
          <p className="mt-2 text-base text-gray-700 md:text-lg">
            লেটেস্ট স্মার্ট গ্যাজেট, লাইফস্টাইল অ্যাকসেসরিজ এবং চমৎকার গিফ্ট আইটেমের সেরা কালেকশন এক ছাদের নিচে!
          </p>
        </div>

        {/* Mobile Swiper Slider with Controls */}
        <div className="relative block sm:hidden">
          <Swiper
            modules={[Autoplay, Navigation]}
            spaceBetween={16}
            slidesPerView={1.2}
            loop={true}
            autoplay={{
              delay: 2500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            navigation={{
              prevEl: ".custom-prev",
              nextEl: ".custom-next",
            }}
            grabCursor={true}
            className="w-full !pb-4"
          >
            {features.map((item, index) => {
              const Icon = item.icon;
              return (
                <SwiperSlide key={item.id} className="!h-auto">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    viewport={{ once: true }}
                    className="group h-full rounded-2xl border border-purple-100/60 bg-accent/40 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-md transition-all duration-300 group-hover:scale-110 group-hover:bg-[var(--brand-secondary)]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mb-2 text-lg font-bold text-[var(--brand-secondary)] transition-colors group-hover:text-[var(--brand-primary)]">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-gray-600">
                      {item.description}
                    </p>
                  </motion.div>
                </SwiperSlide>
              );
            })}
          </Swiper>

          {/* Navigation Buttons */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 items-center justify-between px-2">
            <button
              type="button"
              className="custom-prev flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-[var(--brand-secondary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-white"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="custom-next flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-[var(--brand-secondary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-white"
              aria-label="Next Slide"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Desktop Layout (Grid View) */}
        <div className="hidden sm:grid sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {features.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="group rounded-2xl border border-purple-100/60 bg-accent/40 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-md transition-all duration-300 group-hover:scale-110 group-hover:bg-[var(--brand-secondary)]">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-lg font-bold text-[var(--brand-secondary)] transition-colors group-hover:text-[var(--brand-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-600">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
