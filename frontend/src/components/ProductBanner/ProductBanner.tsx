"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import Axios from "@/hooks/useAxios";

interface BannerItem {
  id: string | number;
  title: string;
  subtitle?: string | null;
  image: string;
  buttonText?: string | null;
  buttonLink?: string | null;
  position: "SIDEBAR";
  sortOrder: number;
  isActive: boolean;
  startAt?: string | null;
  expiryAt?: string | null;
}

const ProductBanner: React.FC = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchBanner = async () => {
      try {
        const response = await Axios.get("/banners?limit=100");

        if (!mounted) return;

        const data = response?.data?.data;

        const fetchedBanners: BannerItem[] = Array.isArray(data)
          ? data
          : data?.items || [];

        const now = Date.now();

        const activeBanners = fetchedBanners
          .filter((item) => {
            const startTime = item.startAt
              ? new Date(item.startAt).getTime()
              : -Infinity;

            const expiryTime = item.expiryAt
              ? new Date(item.expiryAt).getTime()
              : Infinity;

            return (
              item.position === "SIDEBAR" &&
              item.isActive &&
              Boolean(item.image) &&
              startTime <= now &&
              expiryTime >= now
            );
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);

        setBanners(activeBanners);
      } catch (error) {
        console.error("Failed to fetch banner:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void fetchBanner();

    return () => {
      mounted = false;
    };
  }, []);

  // Loading
  if (loading) {
    return (
      <section className="w-full overflow-hidden">
        <div className="w-full h-[220px] md:h-[270px] bg-secondary animate-pulse" />
      </section>
    );
  }

  // No banner
  if (banners.length === 0) {
    return null;
  }

  return (
    <section className="w-full overflow-hidden">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={0}
        slidesPerView={1}
        navigation
        pagination={{ clickable: true }}
        autoplay={{ delay: 4000, disableOnInteraction: false }}
        loop={banners.length > 1}
        className="w-full h-[220px] md:h-[270px]"
      >
        {banners.map((banner) => (
          <SwiperSlide key={banner.id}>
            <div className="relative w-full h-full">
              <Image
                src={banner.image}
                alt={banner.title || "Banner"}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
};

export default ProductBanner;