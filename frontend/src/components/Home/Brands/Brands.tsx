"use client";

import Image from "next/image";

const brandLogos = [
  { id: 1, name: "Chhayaghar", logo: "/assets/brands/Chhayaghar.jpg" },
  { id: 2, name: "HandCrapt", logo: "/assets/brands/HandCraft.jpg" },
  { id: 3, name: "GiftArt", logo: "/assets/brands/GiftArt.jpg" },
  { id: 4, name: "LoveBox", logo: "/assets/brands/LoveBox.jpg" },
  { id: 5, name: "WoodCraftzz", logo: "/assets/brands/WoodCraftzz.jpg" },
];

const Brands = () => {
  const logos = [...brandLogos, ...brandLogos];

  return (
    <section className="relative overflow-hidden bg-accent/30 py-5 md:py-10">
      <div className="relative text-center mb-12 px-4">
        <h2 className="mt-4 text-3xl sm:text-4xl font-bold text-[var(--brand-secondary)] tracking-tight">
          বিশ্বস্ত পার্টনার ও{" "}
          <span className="text-primary">প্রিমিয়াম ব্র্যান্ড</span>
        </h2>

        <p className="mt-4 mx-auto max-w-xl text-sm sm:text-lg text-gray-600">
          আমরা দেশের সেরা ব্র্যান্ড ও বিশ্বস্ত পার্টনারদের সাথে কাজ করি।
        </p>
      </div>

      <div className="relative mx-auto container overflow-hidden">
        {/* Left fade */}
        <div className="pointer-events-none absolute left-0 top-0 z-20 h-full w-14 sm:w-32 bg-gradient-to-r from-white via-white/50 to-transparent" />

        {/* Right fade */}
        <div className="pointer-events-none absolute right-0 top-0 z-20 h-full w-14 sm:w-32 bg-gradient-to-l from-white via-white/50 to-transparent" />

        <div className="marquee flex overflow-hidden select-none">
          <div className="marquee-content flex shrink-0 items-center justify-around gap-4 animate-smooth-marquee [animation-play-state:running] hover:[animation-play-state:paused]">
            {logos.map((brand, i) => (
              <div
                key={i}
                className="group flex w-44 sm:w-52 shrink-0 flex-col items-center mx-3 sm:mx-4 rounded-2xl border border-black/5 bg-white py-6 px-4 transition-all duration-300 hover:border-primary/25 hover:scale-105 hover:shadow-[0_8px_24px_-10px_rgba(188,45,146,0.25)]"
              >
                <div className="relative h-14 w-full sm:h-26">
                  <Image
                    src={brand.logo}
                    alt={brand.name}
                    fill
                    sizes="(max-width: 640px) 176px, 208px"
                    className="object-contain opacity-100 transition duration-300"
                  />
                </div>

                {/* Consistent underline accent — fills on hover */}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Smooth Marquee Animation CSS */}
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-smooth-marquee {
          animation: marquee 20s linear infinite;
          will-change: transform;
        }
      `}</style>
    </section>
  );
};

export default Brands;