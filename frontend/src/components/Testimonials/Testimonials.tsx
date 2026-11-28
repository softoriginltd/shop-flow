"use client";

import React from "react";
import Image from "next/image";
import { Star, Quote } from "lucide-react";

// Swiper modules & React components
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";

// Swiper styles
import "swiper/css";
import "swiper/css/pagination";

const reviewsData = [
  {
    id: 1,
    name: "আরিফ আহমেদ",
    role: "ঢাকা",
    comment:
      "Shop Flow থেকে একটা টিডব্লিউএস এয়ারপডস কিনেছিলাম। যেমন কোয়ালিটি চেয়েছিলাম তেমনই পেয়েছি, বিশেষ করে ব্যাটারি ব্যাকআপ দারুণ!",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
  },
  {
    id: 2,
    name: "নুসরাত জাহান",
    role: "গাজীপুর",
    comment:
      "বন্ধুর জন্মদিনের জন্য একটা গ্যাজেট ও গিফ্ট বক্সের অর্ডার করি। সুন্দর গিফ্ট র‍্যাপিং ও কাস্টম নোট যুক্ত করে দেওয়ায় থ্যাংক ইউ Shop Flow!",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
  },
  {
    id: 3,
    name: "তানভীর হোসেন",
    role: "চট্টগ্রাম",
    comment:
      "স্মার্টওয়াচের ফিনিশিং ও ডিসপ্লে কোয়ালিটি এক কথায় চমৎকার। ২ দিনের মধ্যে ঢাকায় ক্যাশ অন ডেলিভারিতে পার্সেল পেয়েছি।",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150",
  },
  {
    id: 4,
    name: "সাদিয়া পারভীন",
    role: "সিলেট",
    comment:
      "আমার ভাইয়ের জন্য একটা আরজিবি গেমিং হেডফোন নিয়েছিলাম। সাউন্ড কোয়ালিটি খুব ভালো এবং প্যাকেজিং অনেক প্রিমিয়াম ছিল।",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
  },
  {
    id: 5,
    name: "মাহমুদুল হাসান",
    role: "রাজশাহী",
    comment:
      "ফাস্ট চার্জিং ক্যাবল আর পাওয়ার ব্যাংক আর্ডার করেছিলাম। অরিজিনাল প্রোডাক্ট দেওয়ার জন্য ধন্যবাদ। সার্ভিসে খুবই সন্তুষ্ট।",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
  },
  {
    id: 6,
    name: "ফারজানা ইয়াসমিন",
    role: "খুলনা",
    comment:
      "ডেস্ক ডেকোরেশনের জন্য মিনি এলইডি নাইট ল্যাম্প আর কাস্টমাইজড অ্যাকসেসরিজগুলো অনেক কিউট ছিল! প্রোডাক্ট পেয়ে বোন খুব খুশি।",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150",
  },
  {
    id: 7,
    name: "রাশেদুল ইসলাম",
    role: "বগুড়া",
    comment:
      "পণ্য হাতে পাওয়ার পর চেক করে পেমেন্ট করার সুবিধা থাকায় একদম নিশ্চিন্তে অর্ডার করতে পেরেছি। ১০ এ ১০ দেওয়ার মতো সার্ভিস!",
    rating: 5,
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
  },
  {
    id: 8,
    name: "মেহেজাবীন মেহনাজ",
    role: "কুমিল্লা",
    comment:
      "কাস্টমার সাপোর্টের ব্যবহার খুব অমায়িক ছিল। কোনো প্রশ্ন করার সাথে সাথে উত্তর পেয়েছি। অনলাইন শপিংয়ের জন্য সেরা পেজ।",
    rating: 5,
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150",
  },
];

const Testimonials = () => {
  return (
    <section className="pt-5 md:pt-7">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 md:mb-10">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--brand-secondary)] mt-3 tracking-tight">
            আমাদের সন্তুষ্ট{" "}
            <span className="text-primary">গ্রাহকদের মতামত</span>
          </h2>
          <p className="text-gray-700 text-sm sm:text-lg mt-2 leading-relaxed">
            Shop Flow থেকে প্রিয় গ্যাজেট ও উপহারসামগ্রী কেনাকাটায় গ্রাহকদের বাস্তব অভিজ্ঞতার গল্প।
          </p>
        </div>

        {/* Reviews Swiper Slider */}
        <div className="testimonial-swiper-container">
          <Swiper
            modules={[Autoplay, Pagination]}
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            pagination={{
              clickable: true,
            }}
            loop={true}
            spaceBetween={24}
            breakpoints={{
              640: { slidesPerView: 1 },
              768: { slidesPerView: 2 },
              1024: { slidesPerView: 3 },
            }}
            className="w-full !pb-10"
          >
            {reviewsData.map((review) => (
              <SwiperSlide key={review.id} className="!h-auto flex">
                <div className="w-full bg-white p-6 sm:p-7 rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-[var(--brand-primary)]/30 transition-all duration-300 relative flex flex-col justify-between group">
                  <Quote className="absolute top-6 right-6 w-9 h-9 text-[var(--brand-primary)]/15 transition-transform duration-300 group-hover:scale-110 group-hover:text-[var(--brand-primary)]/25" />

                  <div>
                    {/* Rating Stars */}
                    <div className="flex gap-1 text-amber-400 mb-4">
                      {[...Array(review.rating)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-4 h-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>

                    {/* Comment */}
                    <p className="text-gray-600 text-sm leading-relaxed mb-6 font-medium">
                      {review.comment}
                    </p>
                  </div>

                  {/* User Info */}
                  <div className="flex items-center gap-3.5 pt-4 border-t border-gray-100 mt-auto">
                    <div className="relative size-11 rounded-full overflow-hidden border-2 border-[var(--brand-primary)]/60 shadow-sm shrink-0">
                      <Image
                        src={review.avatar}
                        alt={review.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--brand-secondary)]">
                        {review.name}
                      </h3>
                      <p className="text-xs text-gray-400 font-normal">
                        {review.role}
                      </p>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      {/* CSS For Swiper Layout & Pagination Fixing */}
      <style jsx global>{`
        .testimonial-swiper-container .swiper-wrapper {
          display: flex !important;
        }
        .testimonial-swiper-container .swiper-slide {
          height: auto !important;
        }
        .testimonial-swiper-container .swiper-pagination {
          position: relative !important;
          bottom: 0 !important;
          margin-top: 15px !important;
        }
        .testimonial-swiper-container .swiper-pagination-bullet {
          background: var(--brand-primary) !important;
          opacity: 0.2;
          width: 8px;
          height: 8px;
          transition: all 0.3s ease;
        }
        .testimonial-swiper-container .swiper-pagination-bullet-active {
          opacity: 1;
          width: 26px !important;
          border-radius: 999px !important;
        }
      `}</style>
    </section>
  );
};

export default Testimonials;