"use client";

import React from "react";
import Link from "next/link";
import { Heart, LayoutGrid, Home } from "lucide-react";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";

interface MobileBottomBarProps {
  onCategoryClick?: () => void;
  onWishlistClick?: () => void;
  whatsappNumber?: string;
}

const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  onCategoryClick,
  onWishlistClick,
  whatsappNumber,
}) => {
  const pathname = usePathname();
  const normalizedWhatsappNumber = (
    whatsappNumber ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    ""
  )
    .replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
    .replace(/\D/g, "")
    .replace(/^0/, "880");
  const whatsappHref = normalizedWhatsappNumber
    ? `https://wa.me/${normalizedWhatsappNumber}`
    : "#";

  const tabClass = (isActive = false) =>
    `flex h-12 w-full flex-col items-center justify-center gap-0.5 py-1 text-secondary transition-colors hover:text-primary ${isActive ? "text-primary" : ""}`;

  const tabs = [
    {
      key: "home",
      node: (
        <Link href="/" className={tabClass(pathname === "/")}>
          <Home className="h-5 w-5" />
          <span className="text-[11px] font-medium leading-tight">হোম</span>
        </Link>
      ),
    },
    {
      key: "category",
      node: (
        <button
          type="button"
          onClick={onCategoryClick}
          className={tabClass()}
        >
          <LayoutGrid className="h-5 w-5" />
          <span className="text-[11px] font-medium leading-tight">ক্যাটাগরি</span>
        </button>
      ),
    },
    {
      key: "wishlist",
      node: (
        <button type="button" onClick={onWishlistClick} className={tabClass()}>
          <Heart className="h-5 w-5" />
          <span className="text-[11px] font-medium leading-tight">Wishlist</span>
        </button>
      ),
    },
    {
      key: "whatsapp",
      node: (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={tabClass()}
        >
          <FaWhatsapp className="h-5 w-5" />
          <span className="text-[11px] font-medium leading-tight">WhatsApp</span>
        </a>
      ),
    },
  ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 w-full max-w-full overflow-x-hidden border-t border-secondary/10 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(0,0,0,0.05)] lg:hidden">
      <div className="grid w-full grid-cols-4 items-center">
        {tabs.map((tab) => (
          <div key={tab.key} className="flex w-full justify-center">
            {tab.node}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MobileBottomBar;
