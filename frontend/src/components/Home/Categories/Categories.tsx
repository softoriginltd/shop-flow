"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ImageIcon } from "lucide-react";

// Swiper modules & React components
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";

// Swiper styles
import "swiper/css";
import "swiper/css/navigation";

import Axios from "@/hooks/useAxios";
import { useQuery } from "@tanstack/react-query";

interface Category {
  id: string | number;
  name: string;
  description: string;
  image: string | null;
  slug: string;
}

const getCategoryImage = (image: Category["image"]) => {
  const value = image?.trim();
  return value ? value : null;
};

function CategoryImage({
  category,
  sizes = "(min-width: 1280px) 14vw, (min-width: 768px) 18vw, 25vw",
  priority = false,
}: {
  category: Category;
  sizes?: string;
  priority?: boolean;
}) {
  const image = getCategoryImage(category.image);

  if (!image) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
        <ImageIcon className="size-7" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={image}
      alt={category.name}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover transition-transform duration-300 group-hover:scale-102"
    />
  );
}

const Categories: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const result = await Axios.get("/categories?status=ACTIVE");
      return result.data?.data;
    },
  });

  const categoryData = data?.items;
  const categories: Category[] = categoryData ?? [];

  return (
    <section className="container mx-auto px-4  sm:px-6 py-5 md:py-10">
      {/* Title Header */}
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-secondary sm:text-3xl">
          সেরা <span className="text-primary"> ক্যাটাগরি</span>
        </h2>
      </div>

      {isLoading && (
        <div className="grid grid-cols-4 gap-3 md:grid-cols-6 lg:grid-cols-7">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="min-w-0 animate-pulse">
              <div className="aspect-square rounded-xl border border-secondary/10 bg-secondary/10 md:rounded-2xl" />
              <div className="mx-auto mt-3 h-3 w-3/4 rounded bg-secondary/10" />
            </div>
          ))}
        </div>
      )}

      {/* Mobile category flex layout (centered last row) */}
      {!isLoading && <div className="flex flex-wrap justify-center gap-3 md:hidden">
        {categories?.map((category: Category, index: number) => (
          <Link
            key={category.id}
            href={"/category/" + category.slug}
            className="group flex w-[calc(25%-9px)] min-w-0 flex-col items-center text-center"
          >
            <div className="aspect-square w-full overflow-hidden rounded-xl border border-border/60 bg-white shadow-sm transition-all group-active:scale-95">
              <div className="relative h-full w-full">
                <CategoryImage
                  category={category}
                  sizes="25vw"
                  priority={index === 0}
                />
              </div>
            </div>

            <h3 className="mt-2 line-clamp-2 text-[11px] font-medium leading-4 text-secondary">
              {category.name}
            </h3>
          </Link>
        ))}
      </div>}

      {/* Desktop category carousel */}
      {!isLoading && <div className="relative hidden md:block">
        <Swiper
          modules={[Navigation, Autoplay]}
          navigation={{
            prevEl: ".categories-swiper-prev",
            nextEl: ".categories-swiper-next",
          }}
          autoplay={{
            delay: 3500,
            disableOnInteraction: false,
          }}
          spaceBetween={16}
          breakpoints={{
            320: { slidesPerView: 2.5, spaceBetween: 12 },
            480: { slidesPerView: 3.5, spaceBetween: 16 },
            640: { slidesPerView: 4.5, spaceBetween: 16 },
            768: { slidesPerView: 5.5, spaceBetween: 20 },
            1024: { slidesPerView: 6.5, spaceBetween: 20 },
            1280: { slidesPerView: 7, spaceBetween: 24 },
          }}
          className="w-full"
        >
          {categories?.map((category: Category, index: number) => (
            <SwiperSlide key={category.id}>
              <Link
                href={`/category/${category.slug}`}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                {/* Image Container */}
                <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-white shadow-sm transition-all duration-300 transform group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-md">
                  <div className="relative h-full w-full">
                    <CategoryImage category={category} priority={index === 0} />
                  </div>
                </div>

                {/* Category Name */}
                <h3 className="mt-3 line-clamp-1 text-xs font-semibold text-foreground/90 transition-colors group-hover:text-primary sm:text-lg">
                  {category.name}
                </h3>
              </Link>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Previous Button */}
        <button
          type="button"
          aria-label="Previous category"
          className="categories-swiper-prev absolute left-1 top-1/2 z-10 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-gray-400 text-secondary shadow-md transition hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:-left-4"
        >
          <span aria-hidden="true" className="text-xl leading-none text-white">
            &#8249;
          </span>
        </button>

        {/* Next Button */}
        <button
          type="button"
          aria-label="Next category"
          className="categories-swiper-next absolute right-1 top-1/2 z-10 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-gray-400 text-secondary shadow-md transition hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:-right-4"
        >
          <span aria-hidden="true" className="text-xl leading-none text-white">
            &#8250;
          </span>
        </button>
      </div>}
    </section>
  );
};

export default Categories;
