"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import Axios from "@/hooks/useAxios";

// ============================================================
// TYPES
// ============================================================

interface BannerItem {
  id: string | number;
  title: string;
  subtitle?: string | null;
  image: string;
  buttonText?: string | null;
  buttonLink?: string | null;
  position: "HERO" | "PROMO" | "SIDEBAR";
  sortOrder: number;
  isActive: boolean;
  startAt?: string | null;
  expiryAt?: string | null;
}

// ============================================================
// DESKTOP FALLBACK

const fallbackHeroBanners: BannerItem[] = [
  {
    id: "fallback-1",
    title: "সুন্দর স্মৃতি উপহার দিন প্রিয়জনকে!",
    subtitle:
      "আমাদের এক্সক্লুসিভ কাস্টমাইজড গিফট বক্স ও স্টেশনরি দিয়ে সাজিয়ে তুলুন বিশেষ মুহূর্ত।",
    image: "/assets/banner/banner11.jpeg",
    buttonText: "উপহারের কালেকশন",
    buttonLink: "/category/gift-boxes",
    position: "HERO",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "fallback-2",
    title: "ভালোবাসার স্মৃতি, প্রতিদিনের মগে।",
    subtitle:
      "নিজের পছন্দের ছবি ও মেসেজ দিয়ে তৈরি করুন প্রিমিয়াম ফটো ফ্রেম এবং কাস্টম মগ।",
    image: "/assets/banner/banner12.jpeg",
    buttonText: "ফ্রেম কালেকশন",
    buttonLink: "/category/mugs-frames",
    position: "HERO",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "fallback-3",
    title: "সব কিছু একসাথে এক জায়গায়!",
    subtitle:
      "উৎসব কিংবা যেকোনো অনুষ্ঠানে প্রিয় মানুষকে চমকে দিতে বেছে নিন আমাদের নতুন কালেকশন।",
    image: "/assets/banner/banner13.jpeg",
    buttonText: "এখনই শপ করুন",
    buttonLink: "/products",
    position: "HERO",
    sortOrder: 3,
    isActive: true,
  },
];

// ============================================================
// BANNER VISIBILITY
// ============================================================

const isBannerVisible = (banner: BannerItem) => {
  const now = Date.now();

  const startTime = banner.startAt
    ? new Date(banner.startAt).getTime()
    : -Infinity;

  const expiryTime = banner.expiryAt
    ? new Date(banner.expiryAt).getTime()
    : Infinity;

  return (
    banner.isActive &&
    Boolean(banner.image) &&
    startTime <= now &&
    expiryTime >= now
  );
};

// ============================================================
// GET API ITEMS
// ============================================================

const getBannerItems = (value: unknown): BannerItem[] => {
  const response = value as {
    data?: BannerItem[] | { items?: BannerItem[] };
  };

  const data = response?.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (data && Array.isArray(data.items)) {
    return data.items;
  }

  return [];
};

// ============================================================
// GET HERO BANNERS
// ============================================================

const getHeroBanners = (value: unknown): BannerItem[] => {
  const items = getBannerItems(value);

  return items
    .filter((banner) => banner.position === "HERO" && isBannerVisible(banner))
    .sort((a, b) => a.sortOrder - b.sortOrder);
};

// ============================================================
// GET PROMO BANNERS
// ============================================================

const getPromoBanners = (value: unknown): BannerItem[] => {
  const items = getBannerItems(value);

  return items
    .filter((banner) => banner.position === "PROMO" && isBannerVisible(banner))
    .sort((a, b) => a.sortOrder - b.sortOrder);
};

// ============================================================
// COMPONENT
// ============================================================

const Banner: React.FC = () => {
  const [heroBanners, setHeroBanners] =
    useState<BannerItem[]>(fallbackHeroBanners);

  const [promoBanners, setPromoBanners] = useState<BannerItem[]>([]);

  const [loading, setLoading] = useState(true);

  // ==========================================================
  // FETCH BANNERS
  // ==========================================================

  useEffect(() => {
    let mounted = true;

    const fetchBanners = async () => {
      try {
        const response = await Axios.get("/banners?limit=100");

        if (!mounted) return;

        const heroes = getHeroBanners(response.data);
        const promos = getPromoBanners(response.data);

        // Desktop HERO
        if (heroes.length > 0) {
          setHeroBanners(heroes);
        }

        // Mobile PROMO
        setPromoBanners(promos);
      } catch (error) {
        console.error("Failed to fetch banners:", error);

        // Desktop fallback already exists.
        // Mobile remains empty if API fails.
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void fetchBanners();

    return () => {
      mounted = false;
    };
  }, []);

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <section className="w-full overflow-hidden">
        <div className="relative w-full aspect-[20/10] md:aspect-[24/7] bg-secondary animate-pulse" />
      </section>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <section className="w-full overflow-hidden">
      {/* ====================================================== */}
      {/* DESKTOP — HERO ONLY                                   */}
      {/* ====================================================== */}

      <div className="hidden md:block">
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          spaceBetween={0}
          slidesPerView={1}
          loop={heroBanners.length > 1}
          autoplay={
            heroBanners.length > 1
              ? {
                  delay: 4000,
                  disableOnInteraction: false,
                }
              : false
          }
          pagination={{
            clickable: true,
          }}
          navigation
          className="hero-banner-swiper"
        >
          {heroBanners.map((banner) => (
            <SwiperSlide key={banner.id}>
              <div className="relative w-full aspect-[25/8] 2xl:aspect-[26/8]">
                <Image
                  src={banner.image}
                  alt={banner.title || "Hero Banner"}
                  fill
                  priority
                  sizes="100vw"
                  className="object-fill"
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* ====================================================== */}
      {/* MOBILE — PROMO ONLY                                   */}
      {/* ====================================================== */}

      <div className="block md:hidden">
        {promoBanners.length > 0 ? (
          <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            spaceBetween={0}
            slidesPerView={1}
            loop={promoBanners.length > 1}
            autoplay={
              promoBanners.length > 1
                ? {
                    delay: 4000,
                    disableOnInteraction: false,
                  }
                : false
            }
            pagination={{
              clickable: true,
            }}
            navigation
            className="hero-banner-swiper"
          >
            {promoBanners.map((banner) => (
              <SwiperSlide key={banner.id}>
                <div className="relative w-full aspect-[20/10]">
                  <Image
                    src={banner.image}
                    alt={banner.title || "Promo Banner"}
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : null}
      </div>

      {/* ====================================================== */}
      {/* SWIPER CUSTOM STYLE                                    */}
      {/* ====================================================== */}

      <style jsx global>{`
        /* ================================
           Navigation
        ================================= */

        .hero-banner-swiper .swiper-button-next,
        .hero-banner-swiper .swiper-button-prev {
          width: 38px;
          height: 38px;
          border-radius: 9999px;
          padding: 10px;

          color: #ffffff !important;
          background: rgba(0, 0, 0, 0.25);

          transition: all 0.25s ease;
        }

        .hero-banner-swiper .swiper-button-next:hover,
        .hero-banner-swiper .swiper-button-prev:hover {
          background: var(--brand-accent);
          color: var(--brand-secondary) !important;
        }

        .hero-banner-swiper .swiper-button-next::after,
        .hero-banner-swiper .swiper-button-prev::after {
          font-size: 17px !important;
          font-weight: 700;
        }

        /* ================================
           Pagination
        ================================= */

        .hero-banner-swiper .swiper-pagination {
          bottom: 18px !important;
        }

        .hero-banner-swiper .swiper-pagination-bullet {
          width: 9px;
          height: 9px;

          background: #ffffff !important;
          opacity: 0.65;

          transition: all 0.25s ease;
        }

        .hero-banner-swiper .swiper-pagination-bullet-active {
          width: 24px;
          border-radius: 9999px;

          background: var(--brand-accent) !important;
          opacity: 1;
        }

        /* ================================
           Mobile
        ================================= */

        @media (max-width: 640px) {
          .hero-banner-swiper .swiper-button-next,
          .hero-banner-swiper .swiper-button-prev {
            width: 32px;
            height: 32px;
          }

          .hero-banner-swiper .swiper-button-next::after,
          .hero-banner-swiper .swiper-button-prev::after {
            font-size: 13px !important;
          }

          .hero-banner-swiper .swiper-pagination {
            bottom: 10px !important;
          }

          .hero-banner-swiper .swiper-pagination-bullet {
            width: 7px;
            height: 7px;
          }

          .hero-banner-swiper .swiper-pagination-bullet-active {
            width: 18px;
          }
        }
      `}</style>
    </section>
  );
};

export default Banner;
