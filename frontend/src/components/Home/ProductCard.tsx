"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Plus, ShoppingBag, Star, Tag } from "lucide-react";
import { toast } from "sonner";
import type { HomeProduct } from "./productData";
import { Button } from "../ui/button";
import Axios from "@/hooks/useAxios";
import { getStoredAuthUser } from "@/lib/auth-storage";
import { notifyWishlistChanged, WISHLIST_CHANGE_EVENT } from "@/lib/wishlist-events";
import { addGuestWishlistItem, getGuestWishlist } from "@/lib/wishlist-storage";

type ProductCardProps = {
  product: HomeProduct;
  badge?: string;
  showRating?: boolean;
  onAddToCart?: (product: HomeProduct) => void;
};

export default function ProductCard({
  product,
  badge,
  showRating = true,
}: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addingToWishlist, setAddingToWishlist] = useState(false);

  useEffect(() => {
    const syncWishlist = () => {
      setIsWishlisted(getGuestWishlist().some((item) => item.productId === String(product.id)));
    };
    syncWishlist();
    window.addEventListener(WISHLIST_CHANGE_EVENT, syncWishlist);
    return () => window.removeEventListener(WISHLIST_CHANGE_EVENT, syncWishlist);
  }, [product.id]);

  const addToWishlist = async () => {
    if (addingToWishlist || isWishlisted) return;
    setAddingToWishlist(true);
    const guestProduct = {
      id: String(product.id),
      name: product.name,
      slug: product.slug,
      sku: product.sku || String(product.id),
      price: Number(product.originalPrice ?? product.price),
      salePrice: product.originalPrice ? Number(product.price) : null,
      stockStatus: product.stockStatus || "AVAILABLE",
      thumbnail: product.image,
      freeDelivery: Boolean(product.freeDelivery),
    };

    try {
      if (getStoredAuthUser()) {
        try {
          await Axios.post("/wishlist", { productId: String(product.id) }, { withCredentials: true });
        } catch (error) {
          const status = (error as { response?: { status?: number } })?.response?.status;
          if (status !== 401) throw error;
          addGuestWishlistItem(guestProduct);
        }
      } else {
        addGuestWishlistItem(guestProduct);
      }
      setIsWishlisted(true);
      notifyWishlistChanged();
      toast.success("Wishlist-এ যোগ হয়েছে");
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "Wishlist-এ যোগ করা যায়নি");
    } finally {
      setAddingToWishlist(false);
    }
  };

  const discount = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100,
      )
    : 0;

  const stockStatus = product.stockStatus;
  const stockConfig = {
    AVAILABLE: {
      label: "Available",
      pingClass: "bg-emerald-400",
      dotClass: "bg-emerald-500",
      bgClass: "bg-emerald-500/10 text-emerald-700 border-emerald-200/60",
    },
    LOW_STOCK: {
      label: "Low Stock",
      pingClass: "bg-amber-400",
      dotClass: "bg-amber-500",
      bgClass: "bg-amber-500/10 text-amber-700 border-amber-200/60",
    },
    OUT_OF_STOCK: {
      label: "Out of Stock",
      pingClass: "bg-rose-400",
      dotClass: "bg-rose-500",
      bgClass: "bg-rose-500/10 text-rose-700 border-rose-200/60",
    },
    COMING_SOON: {
      label: "Coming Soon",
      pingClass: "bg-sky-400",
      dotClass: "bg-sky-500",
      bgClass: "bg-sky-500/10 text-sky-700 border-sky-200/60",
    },
  } as const;

  const currentStock = stockStatus ? stockConfig[stockStatus] : null;

  return (
    <article className="group relative flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[var(--brand-primary)]/30 hover:shadow-xl hover:shadow-slate-200/50 sm:rounded-2xl">
      
      {/* Product Image Section */}
      <div className="relative">
        <Link
          href={`/product/${product.slug}`}
          className="relative block aspect-square w-full min-w-0 overflow-hidden bg-slate-50/70 p-2.5 min-[380px]:p-3 sm:p-5"
        >
        {/* Discount / Custom Badge */}
        {(badge || discount > 0) && (
          <span className="absolute left-2 top-2 z-10 rounded-full bg-[var(--brand-primary)] px-2 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm transition-transform group-hover:scale-105 min-[380px]:left-3 min-[380px]:top-3 min-[380px]:px-2.5 sm:text-xs">
            {badge || `-${discount}%`}
          </span>
        )}

        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
          className="object-contain object-center transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Variant Indicator */}
        {product.hasVariants && (
          <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-sm border border-slate-200/60 backdrop-blur-md">
            Ekadhik Variant
          </span>
        )}
        </Link>
        <button
          type="button"
          onClick={() => void addToWishlist()}
          disabled={addingToWishlist || isWishlisted}
          aria-label={isWishlisted ? "Wishlist-এ যোগ হয়েছে" : "Wishlist-এ যোগ করুন"}
          title={isWishlisted ? "Wishlist-এ যোগ হয়েছে" : "Wishlist-এ যোগ করুন"}
          className="absolute bottom-3 right-3 z-20 flex size-[25px] cursor-pointer items-center justify-center rounded-full bg-[var(--brand-primary)] text-white shadow-lg transition hover:scale-105 hover:brightness-90 disabled:cursor-default disabled:opacity-90 sm:size-[28px]"
        >
          {addingToWishlist ? <span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : isWishlisted ? <Check className="size-3.5" /> : <Plus className="size-4" />}
        </button>
      </div>

      {/* Card Body */}
      <div className="flex min-w-0 flex-1 flex-col p-2 min-[380px]:p-2.5 sm:p-4">
        
        {/* Header Info Row (Category & Stock) */}
        <div className="mb-2 hidden min-w-0 flex-wrap items-center justify-between gap-1.5 sm:flex">
          {product.category ? (
            <span className="inline-flex min-w-0 max-w-full items-center gap-1 overflow-hidden rounded-md bg-[var(--brand-secondary)] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white sm:px-2.5 sm:text-[11px]">
              <Tag className="h-3 w-3 opacity-90" />
              <span className="truncate">{product.category}</span>
            </span>
          ) : (
            <div />
          )}

          {currentStock && (
            <span
              className={`inline-flex max-w-full shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold backdrop-blur-sm sm:gap-1.5 sm:px-2.5 sm:text-[11px] ${currentStock.bgClass}`}
            >
              <span className="relative flex h-2 w-2">
                <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${currentStock.pingClass}`} />
                <span className={`relative inline-flex h-2 w-2 rounded-full ${currentStock.dotClass}`} />
              </span>
              <span className="truncate">{currentStock.label}</span>
            </span>
          )}
        </div>

        {/* Title */}
        <Link href={`/product/${product.slug}`} className="group/title">
          <h3 className="line-clamp-2 min-h-[2.25rem] break-words text-xs font-semibold leading-relaxed text-slate-800 transition-colors group-hover/title:text-[var(--brand-primary)] sm:text-sm">
            {product.name}
          </h3>
        </Link>

        {/* Rating */}
        {showRating && product.reviews > 0 && (
          <div className="mt-2 flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-600">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span className="text-[11px] font-bold">
                {product.rating.toFixed(1)}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              ({product.reviews.toLocaleString()})
            </span>
          </div>
        )}

        {/* Price Section */}
        <div className="mt-auto pt-3.5">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-sm font-extrabold tracking-tight text-[var(--brand-primary)] min-[380px]:text-base sm:text-lg">
              ৳{product.price.toLocaleString("bn-BD")}
            </span>
            {product.originalPrice && (
              <span className="text-[10px] font-medium text-slate-400 line-through min-[380px]:text-xs">
                ৳{product.originalPrice.toLocaleString("bn-BD")}
              </span>
            )}
          </div>

          {/* Action Button */}
          <div className="mt-3">
            {/* Buy Now Button */}
            <Button
              asChild
              className="h-9 min-w-0 w-full gap-1 overflow-hidden rounded-lg bg-[var(--brand-primary)] px-1 text-[11px] font-semibold text-white shadow-sm transition-all hover:bg-[var(--brand-primary)]/90 active:scale-[0.98] min-[380px]:px-2 sm:h-10 sm:gap-1.5 sm:text-xs"
            >
              <Link
                href={`/product/${product.slug}`}
                className="flex min-w-0 items-center justify-center gap-1"
              >
                <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="truncate max-[379px]:hidden">Buy Now</span>
              </Link>
            </Button>
          </div>
        </div>

      </div>
    </article>
  );
}
