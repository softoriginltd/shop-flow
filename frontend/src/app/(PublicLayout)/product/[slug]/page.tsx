"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Loader2,
  Share2,
  Star,
  FileText,
  Maximize2,
  ImagePlus,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { FaWhatsapp } from "react-icons/fa";
import { FaFacebookMessenger } from "react-icons/fa6";

import Axios from "@/hooks/useAxios";
import useAuth from "@/hooks/useAuth";
import {
  notifyWishlistChanged,
  WISHLIST_CHANGE_EVENT,
} from "@/lib/wishlist-events";
import { addGuestWishlistItem, getGuestWishlist, removeGuestWishlistItem } from "@/lib/wishlist-storage";
import ProductCard from "@/components/Home/ProductCard";
import CodCheckout from "@/components/Product/CodCheckout";
import type { HomeProduct } from "@/components/Home/productData";
import Pagination from "@/components/common/Pagination";
import { useSiteSettings } from "@/hooks/useSiteSettings";

type ProductOption = {
  key: string;
  label: string;
  values: string[];
  required?: boolean;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  stock?: number;
  stockStatus?: string;
  description?: string | null;
  shortDescription?: string | null;
  highlights?: unknown;
  specifications?: unknown;
  whatsInTheBox?: string | null;
  warrantyType?: string | null;
  warrantyPeriod?: string | null;
  hasVariants?: boolean;
  variants?: { id: string; title: string; sku: string; price: number; salePrice?: number | null; stock: number; attributes: Record<string, unknown>; imageUrl?: string | null }[];
  category?: { id?: string; name?: string } | null;
  brand?: { name?: string } | null;
  images?: { url?: string | null }[];
  thumbnail?: { url?: string | null } | null;
  isCustomizable?: boolean;
  freeDelivery?: boolean;
  customizationRequirements?: string[] | null;
  options?: ProductOption[] | null;
};

const PRODUCT_DESCRIPTION_TAGS = new Set([
  "h2", "h3", "h4", "p", "br", "strong", "b", "em", "i",
  "u", "s", "ul", "ol", "li", "blockquote", "div", "a", "span", "hr", "img",
]);

const escapeHtmlAttribute = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/\"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const sanitizeDescriptionStyle = (style: string) =>
  style
    .split(";")
    .map((rule) => rule.trim())
    .filter(Boolean)
    .flatMap((rule) => {
      const colon = rule.indexOf(":");
      if (colon < 0) return [];
      const property = rule.slice(0, colon).trim().toLowerCase();
      const value = rule.slice(colon + 1).trim();
      const safeColor = /^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i;
      const isSafe =
        ((property === "color" || property === "background-color") && safeColor.test(value)) ||
        (property === "font-size" && /^\d+(?:\.\d+)?(?:px|pt|em|rem|%)$/i.test(value)) ||
        (property === "text-align" && /^(left|center|right|justify)$/i.test(value)) ||
        (property === "font-weight" && /^(normal|bold|[1-9]00)$/i.test(value)) ||
        (property === "font-style" && /^(normal|italic|oblique)$/i.test(value)) ||
        (property === "text-decoration" && /^(none|underline|line-through|overline)(\s+(underline|line-through|overline))*$/i.test(value));
      return isSafe ? [`${property}: ${value}`] : [];
    })
    .join("; ");

const normalizeLegacyDescriptionFonts = (html: string) =>
  html
    .replace(/<font\b([^>]*)>/gi, (_tag, attributes: string) => {
      const size = attributes.match(/\ssize=(["']?)([1-7])\1/i)?.[2];
      const color = attributes.match(/\scolor=(["'])(.*?)\1/i)?.[2];
      const style = attributes.match(/\sstyle=(["'])(.*?)\1/i)?.[2] || "";
      const legacyFontSizes: Record<string, string> = {
        "1": "12px",
        "2": "14px",
        "3": "16px",
        "4": "18px",
        "5": "24px",
        "6": "32px",
        "7": "48px",
      };
      const mergedStyle = [
        style,
        size ? `font-size: ${legacyFontSizes[size]}` : "",
        color ? `color: ${color}` : "",
      ]
        .filter(Boolean)
        .join("; ");
      const safeStyle = sanitizeDescriptionStyle(mergedStyle);

      return `<span${safeStyle ? ` style="${escapeHtmlAttribute(safeStyle)}"` : ""}>`;
    })
    .replace(/<\/font\s*>/gi, "</span>");

const sanitizeProductDescription = (html: string) =>
  normalizeLegacyDescriptionFonts(html)
    .replace(/<!--([\s\S]*?)-->/g, "")
    .replace(/<(script|style|iframe|object|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (tag, name: string) => {
      const normalizedName = name.toLowerCase();
      if (!PRODUCT_DESCRIPTION_TAGS.has(normalizedName)) return "";
      if (tag.startsWith("</")) return `</${normalizedName}>`;
      if (normalizedName === "br" || normalizedName === "hr") return `<${normalizedName} />`;
      if (normalizedName === "img") {
        const src = tag.match(/\ssrc=(["'])(.*?)\1/i)?.[2] || "";
        if (!/^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif);)/i.test(src)) return "";
        const alt = tag.match(/\salt=(["'])(.*?)\1/i)?.[2] || "";
        return `<img src="${escapeHtmlAttribute(src)}" alt="${escapeHtmlAttribute(alt)}" />`;
      }
      if (normalizedName === "a") {
        const href = tag.match(/\shref=(["'])(.*?)\1/i)?.[2] || "";
        const safeHref = /^(https?:\/\/|mailto:|tel:)/i.test(href) ? href : "#";
        return `<a href="${escapeHtmlAttribute(safeHref)}" target="_blank" rel="noreferrer">`;
      }
      const rawStyle = tag.match(/\sstyle=(["'])(.*?)\1/i)?.[2] || "";
      const safeStyle = sanitizeDescriptionStyle(rawStyle);
      return `<${normalizedName}${safeStyle ? ` style="${escapeHtmlAttribute(safeStyle)}"` : ""}>`;
    });

type ProductReviewImage = {
  id: string;
  url: string;
  altText?: string | null;
};

type ProductReview = {
  id: string;
  customerName: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  images?: ProductReviewImage[];
  likeCount: number;
  likedByMe: boolean;
};

type ReviewListPayload = {
  items?: ProductReview[];
  total?: number;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPage: number;
  };
};

type ReviewStatsPayload = {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: {
    rating: number;
    count: number;
  }[];
};

type WishlistListPayload = {
  items?: {
    productId: string;
  }[];
};

type ApiResponse<T> = T | { data: T };

const fallbackImage = "/assets/banner/banner1.png";
const visitorStorageKey = "pgs_visitor_id";
const productRequestCache = new Map<string, Promise<Product | null>>();

const emptyReviewStats: ReviewStatsPayload = {
  totalReviews: 0,
  averageRating: 0,
  ratingDistribution: [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: 0,
  })),
};

const getProductVisitorId = () => {
  const existing = window.localStorage.getItem(visitorStorageKey);

  if (existing) return existing;

  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  window.localStorage.setItem(visitorStorageKey, id);

  return id;
};

const getAssetUrl = (value?: string | null) => {
  if (!value) return fallbackImage;

  if (/^https?:\/\//i.test(value)) return value;

  const server = process.env.NEXT_PUBLIC_SERVER_URL?.replace(
    /\/api\/v1\/?$/,
    "",
  );

  return `${server}${value.startsWith("/") ? "" : "/"}${value}`;
};

const unwrapApiData = <T,>(value: ApiResponse<T>) =>
  (value as { data?: T }).data ?? (value as T);

const parseJsonValue = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const getProductHighlights = (value: unknown): string[] => {
  const parsed = parseJsonValue(value);
  const items = Array.isArray(parsed)
    ? parsed
    : typeof parsed === "string"
      ? parsed.split(/\r?\n/)
      : [];

  return items
    .filter((item): item is string => typeof item === "string")
    .map((item) =>
      item
        .trim()
        .replace(/^[-\s]+/, "")
        .replace(/^["']+|["';,]+$/g, "")
        .trim(),
    )
    .filter(Boolean);
};

const getProductSpecifications = (
  value: unknown,
): [string, unknown][] => {
  const parsed = parseJsonValue(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return [];

  return Object.entries(parsed as Record<string, unknown>).filter(
    ([label, detail]) => Boolean(label.trim()) && detail != null && String(detail).trim() !== "",
  );
};

const toCardProduct = (product: Product): HomeProduct => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  price: Number(product.salePrice ?? product.price),
  originalPrice:
    product.salePrice && Number(product.salePrice) < Number(product.price)
      ? Number(product.price)
      : undefined,
  image: getAssetUrl(product.thumbnail?.url || product.images?.[0]?.url),
  category: product.category?.name || "All",
  rating: 0,
  reviews: 0,
  sales: 0,
  hasVariants: product.hasVariants,
  shortDescription: product.shortDescription,
});

/* -------------------------------------------------------
   Review Stars
------------------------------------------------------- */
const renderRatingStars = (rating: number, className = "size-4") =>
  Array.from({ length: 5 }, (_, index) => (
    <Star
      key={index}
      className={`${className} ${
        index < Math.round(rating)
          ? "fill-yellow-400 text-yellow-400"
          : "text-gray-300"
      }`}
    />
  ));

const addDefaultSelectedOptions = (
  selectedOptions: Record<string, string>,
  product: Product | null,
) => {
  if (!product?.options?.length) return selectedOptions;

  const nextOptions = { ...selectedOptions };
  let changed = false;

  for (const option of product.options) {
    if (!nextOptions[option.key] && option.values.length > 0) {
      nextOptions[option.key] = option.values[0]!;
      changed = true;
    }
  }

  return changed ? nextOptions : selectedOptions;
};

export default function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();

  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const settings = useSiteSettings();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<HomeProduct[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [reviewRatingFilter, setReviewRatingFilter] = useState<number | null>(null);
  const [reviewLoadedKey, setReviewLoadedKey] = useState<string | null>(null);
  const [reviewLoadError, setReviewLoadError] = useState(false);
  const [reviewRating, setReviewRating] = useState("5");
  const [hoveredReviewRating, setHoveredReviewRating] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImages, setReviewImages] = useState<File[]>([]);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [likingReviewId, setLikingReviewId] = useState<string | null>(null);

  const [reviewStats, setReviewStats] =
    useState<ReviewStatsPayload>(emptyReviewStats);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);

  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});

  const [loading, setLoading] = useState(true);

  const reviewQueryKey = `${product?.id || ""}:${reviewPage}:${reviewRatingFilter ?? "all"}`;
  const reviewLoading = Boolean(product?.id) && reviewLoadedKey !== reviewQueryKey;

  const productHighlights = getProductHighlights(product?.highlights);
  const productSpecifications = getProductSpecifications(product?.specifications);

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isServerWishlisted, setIsServerWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  /* -------------------------------------------------------
     Load Product
  ------------------------------------------------------- */
  useEffect(() => {
    if (!slug) return;

    let active = true;

    let request = productRequestCache.get(slug);

    if (!request) {
      request = Axios.get<{ data?: Product }>(`/products/slug/${slug}`, {
        headers: {
          "x-visitor-id": getProductVisitorId(),
        },
      })
        .then(({ data }) => data.data || null)
        .catch(() => null);

      productRequestCache.set(slug, request);

      window.setTimeout(() => {
        productRequestCache.delete(slug);
      }, 5000);
    }

    request
      .then((nextProduct) => {
        if (active) {
          setSelectedOptions((previousOptions) =>
            addDefaultSelectedOptions(previousOptions, nextProduct),
          );
          setProduct(nextProduct);
        }
      })
      .catch(() => {
        if (active) {
          setProduct(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  /* -------------------------------------------------------
     Related Products
  ------------------------------------------------------- */
  useEffect(() => {
    if (!product?.category?.id) return;

    Axios.get<{ data?: { items?: Product[] } }>(
      `/products?status=PUBLISHED&categoryId=${product.category.id}&limit=8`,
    )
      .then(({ data }) => {
        setRelated(
          (data.data?.items || [])
            .filter((item) => item.id !== product.id)
            .map(toCardProduct),
        );
      })
      .catch(() => setRelated([]));
  }, [product]);

  /* -------------------------------------------------------
     Reviews
  ------------------------------------------------------- */
  useEffect(() => {
    if (!product?.slug || !product?.id) return;

    let active = true;
    const productSlug = encodeURIComponent(product.slug);
    const productId = encodeURIComponent(product.id);

    const loadReviewsBySlug = async () => {
      const params = new URLSearchParams({
        productSlug,
        status: "true",
        page: String(reviewPage),
        limit: "5",
      });
      if (reviewRatingFilter) {
        params.set("rating", String(reviewRatingFilter));
      }
      const [reviewResponse, statsResponse] = await Promise.all([
        Axios.get<ApiResponse<ReviewListPayload>>(
          `/reviews?${params.toString()}`,
          { withCredentials: true },
        ),
        Axios.get<ApiResponse<ReviewStatsPayload>>(
          `/reviews/product/slug/${productSlug}/stats`,
        ),
      ]);

      return {
        list: unwrapApiData(reviewResponse.data),
        stats: unwrapApiData(statsResponse.data),
      };
    };

    const loadReviewsByProductId = async () => {
      const params = new URLSearchParams({
        productId,
        status: "true",
        page: String(reviewPage),
        limit: "5",
      });
      if (reviewRatingFilter) {
        params.set("rating", String(reviewRatingFilter));
      }
      const [reviewResponse, statsResponse] = await Promise.all([
        Axios.get<ApiResponse<ReviewListPayload>>(
          `/reviews?${params.toString()}`,
          { withCredentials: true },
        ),
        Axios.get<ApiResponse<ReviewStatsPayload>>(
          `/reviews/product/${productId}/stats`,
        ),
      ]);

      return {
        list: unwrapApiData(reviewResponse.data),
        stats: unwrapApiData(statsResponse.data),
      };
    };

    loadReviewsBySlug()
      .catch(loadReviewsByProductId)
      .then(({ list, stats }) => {
        if (!active) return;
        const nextReviews = list.items || [];
        const total = list.meta?.total ?? list.total ?? nextReviews.length;
        const totalPages =
          list.meta?.totalPage ?? Math.max(1, Math.ceil(total / 5));

        setReviews(nextReviews);
        setReviewTotal(total);
        setReviewTotalPages(totalPages);

        setReviewStats({
          totalReviews: Number(stats.totalReviews || nextReviews.length || 0),
          averageRating: Number(stats.averageRating || 0),
          ratingDistribution:
            stats.ratingDistribution?.length
              ? stats.ratingDistribution
              : emptyReviewStats.ratingDistribution,
        });
        setReviewLoadError(false);
        setReviewLoadedKey(reviewQueryKey);
      })
      .catch(() => {
        if (!active) return;
        setReviews([]);
        setReviewTotal(0);
        setReviewTotalPages(1);
        setReviewStats(emptyReviewStats);
        setReviewLoadError(true);
        setReviewLoadedKey(reviewQueryKey);
      });

    return () => {
      active = false;
    };
  }, [product?.id, product?.slug, reviewPage, reviewRatingFilter, reviewQueryKey]);

  /* -------------------------------------------------------
     Wishlist
  ------------------------------------------------------- */
  useEffect(() => {
    if (!product?.id || authLoading) return;

    let active = true;

    const syncWishlistStatus = async (showLoader = true) => {
      if (!product?.id || authLoading) return;

      if (!isAuthenticated) {
        const saved = getGuestWishlist().some((item) => item.productId === product.id);
        setIsWishlisted(saved);
        setIsServerWishlisted(false);
        return;
      }

      if (showLoader) {
        setWishlistLoading(true);
      }

      try {
        const { data } = await Axios.get<ApiResponse<WishlistListPayload>>(
          "/wishlist?limit=100",
          {
            withCredentials: true,
          },
        );

        const payload = "data" in data ? data.data : data;
        const serverSaved = Boolean(
          payload.items?.some((item) => item.productId === product.id),
        );
        const guestSaved = getGuestWishlist().some(
          (item) => item.productId === product.id,
        );

        if (active) {
          setIsServerWishlisted(serverSaved);
          setIsWishlisted(serverSaved || guestSaved);
        }
      } catch {
        if (active) {
          const guestSaved = getGuestWishlist().some(
            (item) => item.productId === product.id,
          );
          setIsServerWishlisted(false);
          setIsWishlisted(guestSaved);
        }
      } finally {
        if (active && showLoader) {
          setWishlistLoading(false);
        }
      }
    };

    const loadingTimer = window.setTimeout(() => {
      void syncWishlistStatus();
    }, 0);

    const handleWishlistChange = () => {
      void syncWishlistStatus(false);
    };

    window.addEventListener(WISHLIST_CHANGE_EVENT, handleWishlistChange);

    return () => {
      active = false;

      window.clearTimeout(loadingTimer);

      window.removeEventListener(WISHLIST_CHANGE_EVENT, handleWishlistChange);
    };
  }, [authLoading, isAuthenticated, product?.id]);

  useEffect(() => {
    if (!product?.id || window.location.hash !== "#cod-checkout") return;
    const scrollTimer = window.setTimeout(() => {
      document.getElementById("cod-checkout")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
    return () => window.clearTimeout(scrollTimer);
  }, [product?.id]);

  /* -------------------------------------------------------
     Gallery
  ------------------------------------------------------- */
  const gallery = useMemo(() => {
    const images =
      product?.images?.map((image) => getAssetUrl(image.url)) || [];

    return images.length ? images : [getAssetUrl(product?.thumbnail?.url)];
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center font-medium text-secondary">
        পণ্য লোড হচ্ছে...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-secondary">
          পণ্যটি পাওয়া যায়নি
        </h1>

        <Link
          className="mt-4 inline-block font-semibold text-primary hover:underline"
          href="/products"
        >
          সব পণ্য দেখুন
        </Link>
      </div>
    );
  }

  /* -------------------------------------------------------
     Product Calculations
  ------------------------------------------------------- */
  const price = Number(product.salePrice ?? product.price);
  const selectedVariant = product.variants?.find((variant) => variant.id === selectedVariantId) || product.variants?.[0];
  const currentPrice = Number(selectedVariant?.salePrice ?? selectedVariant?.price ?? price);
  const originalPrice = Number(selectedVariant?.price ?? product.price);
  const currentSku = selectedVariant?.sku || product.sku;

  const discount =
    originalPrice > currentPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  const reviewAverage = reviewStats.averageRating;
  const reviewCount = reviewStats.totalReviews;
  const visibleRating = reviewAverage;
  const visibleRatingCount = reviewCount;

  const ratingDistribution =
    reviewStats.ratingDistribution || emptyReviewStats.ratingDistribution;

  const selectedOptionLines = Object.entries(selectedOptions)
    .filter(([, value]) => value)
    .map(([key, value]) => {
      const opt = product.options?.find((o) => o.key === key);
      return `${opt?.label || key}: ${value}`;
    });

  /* -------------------------------------------------------
     Order Text & Links
  ------------------------------------------------------- */
  const orderText = [
    "Hello, I want to order",
    "",
    `Product: ${product.name}`,
    `Product Code: ${currentSku}`,
    `Price: ৳${currentPrice}`,
    ...(selectedVariant ? [`Variant: ${selectedVariant.title}`] : []),
    ...selectedOptionLines,
    `Link: ${typeof window !== "undefined" ? window.location.href : ""}`,
  ].join("\n");

  const whatsappNumber = (settings.whatsappNumber || "").replace(/^0/, "880");

  // Fallback সহ মেসেঞ্জার লিঙ্ক তৈরি
  const rawMessengerLink = settings.messengerLink || "https://m.me/yourpageusername";
  const messengerHref = `${rawMessengerLink}${
    rawMessengerLink.includes("?") ? "&" : "?"
  }ref=${product.slug}`;

  const handlePrevImage = () => {
    setActiveImage((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setActiveImage((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  const handleCopyCode = () => {
    if (currentSku) {
      void navigator.clipboard.writeText(currentSku);
      toast.success("Product code copied!");
    }
  };

  const handleReviewImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []).filter((file) =>
      file.type.startsWith("image/"),
    );

    setReviewImages((current) => [...current, ...files].slice(0, 5));
    event.target.value = "";
  };

  const removeReviewImage = (index: number) => {
    setReviewImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const submitProductReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!product?.id || reviewSubmitting) return;

    if (!isAuthenticated || !user) {
      toast.error("Please login to submit a review.");
      return;
    }

    const rating = Number(reviewRating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      toast.error("Rating must be between 1 and 5.");
      return;
    }

    const formData = new FormData();
    formData.append("productId", product.id);
    formData.append("customerName", user.name || "Customer");
    formData.append("email", user.email);
    formData.append("rating", String(rating));
    if (reviewComment.trim()) formData.append("comment", reviewComment.trim());
    reviewImages.forEach((file) => formData.append("images", file));

    setReviewSubmitting(true);
    try {
      await Axios.post("/reviews", formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });

      setReviewRating("5");
      setReviewComment("");
      setReviewImages([]);
      toast.success("Review submitted. It will show after approval.");
    } catch (error) {
      toast.error("Unable to submit review.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const toggleReviewLike = async (review: ProductReview) => {
    if (likingReviewId || authLoading) return;

    if (!isAuthenticated) {
      toast.error("Please login to like reviews.");
      return;
    }

    setLikingReviewId(review.id);
    try {
      const response = await Axios.post<ApiResponse<ProductReview>>(
        `/reviews/${review.id}/like`,
        {},
        { withCredentials: true },
      );
      const updatedReview = unwrapApiData(response.data);

      setReviews((current) =>
        current.map((item) => (item.id === review.id ? { ...item, ...updatedReview } : item)),
      );
    } catch (error) {
      toast.error("Unable to update review like.");
    } finally {
      setLikingReviewId(null);
    }
  };
  const toggleWishlist = async () => {
    if (!product?.id || wishlistLoading || authLoading) return;

    setWishlistLoading(true);

    try {
      if (isWishlisted) {
        if (isAuthenticated && isServerWishlisted) {
          await Axios.delete(`/wishlist/product/${product.id}`, {
            withCredentials: true,
          });
        }
        const guestItem = getGuestWishlist().find(
          (item) => item.productId === product.id,
        );
        if (guestItem) removeGuestWishlistItem(guestItem.id);
        setIsWishlisted(false);
        setIsServerWishlisted(false);
        notifyWishlistChanged();
        toast.success("Removed from wishlist.");
      } else if (!isAuthenticated) {
        addGuestWishlistItem({
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          price: Number(product.price),
          salePrice: product.salePrice == null ? null : Number(product.salePrice),
          stockStatus: product.stockStatus || "AVAILABLE",
          thumbnail: product.thumbnail?.url || product.images?.[0]?.url || null,
          freeDelivery: Boolean(product.freeDelivery),
        });
        setIsWishlisted(true);
        notifyWishlistChanged();
        toast.success("Added to wishlist.");
      } else {
        await Axios.post(
          "/wishlist",
          { productId: product.id },
          { withCredentials: true },
        );
        setIsWishlisted(true);
        setIsServerWishlisted(true);
        notifyWishlistChanged();
        toast.success("Added to wishlist.");
      }
    } catch (error) {
      const status = (
        error as { response?: { status?: number } }
      )?.response?.status;
      if (status === 401 && !isWishlisted) {
        addGuestWishlistItem({
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          price: Number(product.price),
          salePrice: product.salePrice == null ? null : Number(product.salePrice),
          stockStatus: product.stockStatus || "AVAILABLE",
          thumbnail: product.thumbnail?.url || product.images?.[0]?.url || null,
          freeDelivery: Boolean(product.freeDelivery),
        });
        setIsWishlisted(true);
        setIsServerWishlisted(false);
        notifyWishlistChanged();
        toast.success("Added to wishlist.");
        return;
      }

      const message =
        (
          error as {
            response?: {
              data?: {
                message?: string;
              };
            };
          }
        )?.response?.data?.message || "Unable to update wishlist.";

      toast.error(message);
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <main className="mx-auto container px-4 py-5 sm:px-6 lg:py-8">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-secondary/55">
        <Link href="/" className="transition hover:text-primary">হোম</Link>
        <ChevronRight className="size-3" />
        <Link href="/products" className="transition hover:text-primary">পণ্যসমূহ</Link>
        {product.category?.name ? (
          <>
            <ChevronRight className="size-3" />
            <span>{product.category.name}</span>
          </>
        ) : null}
        <ChevronRight className="size-3" />
        <span className="max-w-[220px] truncate font-medium text-secondary" aria-current="page">{product.name}</span>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        {/* ==================================================
            Left Column: Product Image Gallery
        ================================================== */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-6">
          <div className="group relative aspect-square overflow-hidden rounded-2xl border border-secondary/10 bg-white shadow-sm">

            <Image
              src={gallery[activeImage] || gallery[0]!}
              alt={product.name}
              fill
              loading="eager"
              className="object-contain p-4 sm:p-8 transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>

          <div className="relative flex items-center justify-center gap-2 px-8">
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label="Previous Image"
                className="absolute left-0 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full border border-secondary/10 bg-white text-secondary/80 shadow-sm transition hover:bg-secondary/10"
              >
                <ChevronLeft className="size-5" />
              </button>
            )}

            <div className="flex gap-2 overflow-x-auto py-1">
              {gallery.map((src, index) => (
                <button
                  type="button"
                  key={`${src}-${index}`}
                  onClick={() => setActiveImage(index)}
                  className={`relative size-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === index
                      ? "border-primary ring-2 ring-primary/20"
                      : "border-secondary/10 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>

            {gallery.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                aria-label="Next Image"
                className="absolute right-0 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full border border-secondary/10 bg-white text-secondary/80 shadow-sm transition hover:bg-secondary/10"
              >
                <ChevronRight className="size-5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 pt-1 text-xs font-medium text-secondary/60">
            <Maximize2 className="size-3.5" />
            <span>ক্লিক করে বড় করে দেখুন</span>
          </div>
        </div>

        {/* ==================================================
            Right Column: Product Info
        ================================================== */}
        <section className="flex flex-col gap-4 rounded-2xl border border-secondary/10 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {product.isCustomizable && (
              <span className="rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-white">
                কাস্টমাইজড
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold leading-tight text-secondary sm:text-3xl">
            {product.name}
          </h1>

          {product.shortDescription && (
            <p className="text-sm text-secondary/70">
              {product.shortDescription}
            </p>
          )}

          <div className="flex items-center gap-2">
            <div className="flex items-center">
              {renderRatingStars(visibleRating, "size-4")}
            </div>

            <span className="text-sm font-semibold text-secondary">
              {visibleRating.toFixed(1)}
            </span>

            <span className="text-xs text-secondary/60">
              ({visibleRatingCount} Reviews)
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 border-y border-secondary/10 py-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold text-secondary sm:text-3xl">
                ৳{currentPrice.toLocaleString("en-BD")}
              </span>

              {discount > 0 && (
                <>
                  <span className="text-base text-secondary/50 line-through">
                    ৳{originalPrice.toLocaleString("en-BD")}
                  </span>

                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-secondary/10 bg-secondary/5 px-3 py-1.5 text-xs">
              <span className="text-secondary/60">Product Code</span>
              <span className="font-bold text-secondary">{currentSku}</span>

              <button
                type="button"
                onClick={handleCopyCode}
                title="Copy Product Code"
                aria-label="Copy Product Code"
                className="cursor-pointer text-secondary transition hover:text-primary"
              >
                <Copy className="size-3.5" />
              </button>
            </div>
          </div>

          {product.variants && product.variants.length > 0 && (
            <div className="rounded-2xl border border-primary/15 bg-primary/[0.025] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-secondary">ভ্যারিয়েন্ট বেছে নিন</h3>
                <span className="text-xs text-muted-foreground">{product.variants.length} টি অপশন</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {product.variants.map((variant) => {
                  const active = (selectedVariant?.id || product.variants?.[0]?.id) === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "border-secondary/10 bg-white hover:border-primary/30"
                      }`}
                    >
                      <span className="block text-sm font-semibold text-secondary">{variant.title}</span>
                      <span className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>৳{Number(variant.salePrice ?? variant.price).toLocaleString("en-BD")}</span>
                        <span>{variant.stock > 0 ? `${variant.stock} টি মজুদ` : "স্টক নেই"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {product.isCustomizable && (
            <div className="grid gap-4 rounded-2xl border border-primary/10 bg-primary/5 p-4 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-secondary">
                  <span className="flex size-6 items-center justify-center rounded bg-secondary text-xs text-white">
                    📷
                  </span>
                  ডিজাইনের জন্য প্রয়োজন
                </h3>

                <ul className="space-y-1.5 text-xs text-secondary/80">
                  {(product.customizationRequirements?.length
                    ? product.customizationRequirements
                    : ["১০টি ছবি", "জন্মতারিখ", "নাম", "Birthday Wish"]
                  ).map((req) => (
                    <li key={req} className="flex items-center gap-1.5">
                      <Check className="size-3.5 text-primary" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-primary/20 bg-primary/10/60 p-3 text-center">
                <p className="text-xs font-medium leading-relaxed text-secondary">
                  <span className="font-bold text-primary">♥</span> আপনার দেওয়া
                  ছবি ও তথ্য অনুযায়ী সুন্দরভাবে কাস্টমাইজ করে তৈরি করা হবে।{" "}
                  <span className="font-bold text-primary">♥</span>
                </p>
              </div>
            </div>
          )}

          {product.options && product.options.length > 0 && (
            <div className="space-y-3">
              {product.options.map((option) => (
                <div
                  key={option.key}
                  className="rounded-2xl border border-primary/10 bg-white p-4"
                >
                  <h3 className="mb-2 text-xs font-bold text-secondary">
                    {option.label}
                    {option.required && (
                      <span className="ml-1 text-primary">*</span>
                    )}
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {option.values.map((value) => {
                      const selected = selectedOptions[option.key] === value;

                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [option.key]: value,
                            }))
                          }
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? "border-secondary bg-secondary text-white"
                              : "border-secondary/10 bg-white text-secondary/80 hover:border-primary/30"
                          }`}
                        >
                          {value}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ==================================================
              WhatsApp & Messenger Buttons
          ================================================== */}
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {settings.whatsappNumber && (
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  orderText,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl bg-[#25D366] px-4 py-3 text-white shadow-sm transition hover:bg-[#20BD5A]"
              >
                <div className="flex items-center gap-3">
                  <FaWhatsapp className="size-6 shrink-0" aria-hidden="true" />

                  <div className="text-left">
                    <p className="text-sm font-bold leading-tight">
                      WhatsApp Order
                    </p>

                    <p className="text-[10px] opacity-90">
                      অর্ডার করতে ক্লিক করুন →
                    </p>
                  </div>
                </div>
              </a>
            )}

            {/* Messenger Button Fixed */}
            <a
              href={messengerHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-2xl bg-[#0084FF] px-4 py-3 text-white shadow-sm transition hover:bg-[#0078E7]"
            >
              <div className="flex items-center gap-3">
                <FaFacebookMessenger
                  className="size-6 shrink-0"
                  aria-hidden="true"
                />

                <div className="text-left">
                  <p className="text-sm font-bold leading-tight">
                    Messenger Order
                  </p>

                  <p className="text-[10px] opacity-90">
                    মেসেঞ্জারে অর্ডার করতে ক্লিক করুন →
                  </p>
                </div>
              </div>
            </a>
          </div>

          <CodCheckout
            product={{
              id: product.id,
              name: product.name,
              price: currentPrice,
              freeDelivery: product.freeDelivery ?? false,
              ...(selectedVariant ? { variantId: selectedVariant.id, variantName: selectedVariant.title } : {}),
              options: selectedOptions,
            }}
          />

          {/* ==================================================
              Share & Wishlist
          ================================================== */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() =>
                navigator.share?.({
                  title: product.name,
                  text: orderText,
                  url: window.location.href,
                })
              }
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-secondary/10 bg-secondary/5 px-4 py-2.5 text-xs font-semibold text-secondary transition hover:bg-secondary/10"
            >
              <Share2 className="size-4" />
              Share
            </button>

            <button
              type="button"
              onClick={() => void toggleWishlist()}
              disabled={wishlistLoading || authLoading}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                isWishlisted
                  ? "border-primary bg-primary text-white"
                  : "border-secondary/10 bg-white text-secondary hover:border-primary/30 hover:bg-primary/5"
              }`}
            >
              {wishlistLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Heart
                  className={`size-4 ${isWishlisted ? "fill-current" : ""}`}
                />
              )}

              {isWishlisted ? "Wishlisted" : "Add to wishlist"}
            </button>
          </div>


        </section>
      </div>

      {/* ==================================================
          Product Description
      ================================================== */}
      <section className="mt-10 rounded-2xl border border-primary/10 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-3 border-b border-primary/10 pb-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-secondary">
            <FileText className="size-5" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-secondary">
              পণ্য বিবরণী (Product Description)
            </h2>

            <p className="text-xs text-secondary/60">
              বিস্তারিত তথ্য এবং বিবরণ
            </p>
          </div>
        </div>

        <div className="max-w-none text-sm leading-7 text-secondary/80 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_blockquote]:my-5 [&_blockquote]:rounded-r-xl [&_blockquote]:border-l-4 [&_blockquote]:border-primary/50 [&_blockquote]:bg-primary/[0.04] [&_blockquote]:px-5 [&_blockquote]:py-3 [&_blockquote]:italic [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:font-bold [&_h2]:leading-tight [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:leading-tight [&_h4]:mb-2 [&_h4]:mt-4 [&_h4]:font-semibold [&_hr]:my-6 [&_hr]:border-secondary/20 [&_img]:my-5 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_img]:shadow-sm [&_li]:my-1 [&_li]:ml-6 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:font-bold [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-5">
          {product.description || product.shortDescription ? (
            <div
              dangerouslySetInnerHTML={{
                __html: sanitizeProductDescription(
                  product.description || product.shortDescription || "",
                ),
              }}
            />
          ) : (
            <p className="text-sm text-secondary/60">এই পণ্যের বিস্তারিত তথ্য এখনো যোগ করা হয়নি।</p>
          )}
        </div>

        {productHighlights.length > 0 && (
          <div className="mt-8 rounded-2xl border border-primary/10 bg-gradient-to-br from-white via-white to-primary/[0.03] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-secondary">পণ্যের বিশেষ দিক</h3>
                <p className="mt-1 text-xs text-secondary/55">এই পণ্যের গুরুত্বপূর্ণ সুবিধাগুলো</p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                {productHighlights.length} Highlights
              </span>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {productHighlights.map((item, index) => (
                <li
                  key={`${index}-${item}`}
                  className="group flex items-start gap-3 rounded-xl border border-secondary/10 bg-white px-4 py-3 text-sm text-secondary shadow-sm transition hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-white">
                    <Check className="size-3.5" />
                  </span>
                  <span className="leading-6">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {productSpecifications.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-bold text-secondary">টেকনিক্যাল স্পেসিফিকেশন</h3>
            <dl className="overflow-hidden rounded-xl border border-secondary/10">
              {productSpecifications.map(([label, value], index) => (
                <div
                  key={label}
                  className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-3 px-4 py-3 text-sm ${
                    index % 2 ? "bg-white" : "bg-secondary/[0.035]"
                  }`}
                >
                  <dt className="font-medium text-secondary/65">{label}</dt>
                  <dd className="break-words font-semibold text-secondary">
                    {typeof value === "object" ? JSON.stringify(value) : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {(product.whatsInTheBox ||
          product.warrantyType ||
          product.warrantyPeriod) && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {product.whatsInTheBox && (
              <div className="rounded-xl border border-secondary/10 p-4">
                <h3 className="mb-1 text-sm font-bold text-secondary">বক্সে যা থাকছে</h3>
                <p className="whitespace-pre-line text-sm text-secondary/70">
                  {product.whatsInTheBox.replace(/\\n/g, "\n")}
                </p>
              </div>
            )}
            {(product.warrantyType || product.warrantyPeriod) && (
              <div className="rounded-xl border border-secondary/10 p-4">
                <h3 className="mb-1 text-sm font-bold text-secondary">ওয়ারেন্টি</h3>
                <p className="text-sm text-secondary/70">
                  {product.warrantyType}
                  {product.warrantyType && product.warrantyPeriod && " · "}
                  {product.warrantyPeriod && (
                    <span className="font-medium text-primary">
                      {product.warrantyPeriod}
                    </span>
                  )}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ==================================================
          Customer Reviews
      ================================================== */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-sm">
        <div className="border-b border-primary/10 bg-primary/5 px-6 py-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
            Product feedback
          </p>

          <div className="mt-1 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-bold text-secondary">
                Customer Reviews
              </h2>
            </div>

            <span className="text-xs text-secondary/60">
              {visibleRatingCount.toLocaleString()}{" "}
              {visibleRatingCount === 1 ? "review" : "reviews"}
            </span>
          </div>
        </div>

        <div className="grid gap-6 border-b border-primary/10 p-6 md:grid-cols-[200px_minmax(0,1fr)] md:items-center">
          <div className="text-left md:border-r md:border-primary/10 md:pr-6 md:text-center">
            <p className="text-4xl font-bold text-secondary">
              {visibleRating.toFixed(1)}
              <span className="text-base text-secondary/50">/5</span>
            </p>

            <div className="mt-1 flex justify-start gap-0.5 md:justify-center">
              {renderRatingStars(visibleRating, "size-4")}
            </div>

            <p className="mt-1 text-xs text-secondary/60">Overall rating</p>
          </div>

          <div className="space-y-2">
            <p className="px-2 text-xs font-semibold text-secondary">
              Filter by rating
            </p>
            <button
              type="button"
              aria-pressed={reviewRatingFilter === null}
              onClick={() => {
                setReviewRatingFilter(null);
                setReviewPage(1);
              }}
              className={`w-full rounded-md px-2 py-1 text-left text-xs font-semibold transition ${
                reviewRatingFilter === null
                  ? "bg-primary/10 text-primary"
                  : "text-secondary/60 hover:bg-primary/5"
              }`}
            >
              All ratings
            </button>
            {ratingDistribution.map(({ rating, count }) => (
              <button
                key={rating}
                type="button"
                aria-pressed={reviewRatingFilter === rating}
                onClick={() => {
                  setReviewRatingFilter(rating);
                  setReviewPage(1);
                }}
                className={`flex w-full items-center gap-3 rounded-md px-2 py-1 text-xs transition ${
                  reviewRatingFilter === rating
                    ? "bg-primary/10"
                    : "hover:bg-primary/5"
                }`}
              >
                <span className="flex w-10 items-center gap-1 text-secondary/60">
                  {rating}
                  <Star className="size-3 fill-yellow-400 text-yellow-400" />
                </span>

                <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary/5">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${
                        visibleRatingCount > 0
                          ? (count / visibleRatingCount) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <span className="w-5 text-right text-secondary/50">
                  {count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={submitProductReview} className="border-b border-primary/10 p-5">
          <div className="grid gap-4 lg:grid-cols-[180px_minmax(0,1fr)_220px]">
            <div>
              <label className="text-xs font-semibold text-secondary">Select Your rating</label>
              <div
                className="mt-2 flex h-10 items-center gap-1"
                role="group"
                aria-label="Select your rating"
                onMouseLeave={() => setHoveredReviewRating(null)}
              >
                {Array.from({ length: 5 }, (_, index) => {
                  const rating = index + 1;
                  const activeRating =
                    hoveredReviewRating ?? Number(reviewRating);

                  return (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setReviewRating(String(rating))}
                      onMouseEnter={() => setHoveredReviewRating(rating)}
                      onFocus={() => setHoveredReviewRating(rating)}
                      onBlur={() => setHoveredReviewRating(null)}
                      aria-label={`${rating} ${rating === 1 ? "star" : "stars"}`}
                      aria-pressed={Number(reviewRating) === rating}
                      className="rounded p-1 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Star
                        className={`size-6 ${
                          rating <= activeRating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-secondary/25"
                        }`}
                      />
                    </button>
                  );
                })}
                {/* <span className="ml-2 mr-10 text-xs text-secondary/60">
                  {reviewRating}/5
                </span> */}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-secondary">Review</label>
              <textarea
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                placeholder="Share your experience with this product..."
                className="mt-2 min-h-24 w-full resize-none rounded-lg border border-secondary/10 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-secondary">Photos</label>
              <label className="mt-2 flex h-24 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-primary/30 bg-primary/[0.03] text-center text-xs font-semibold text-primary transition hover:bg-primary/[0.06]">
                <ImagePlus className="mb-1 size-5" />
                Add up to 5 images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleReviewImageChange}
                />
              </label>
            </div>
          </div>

          {reviewImages.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {reviewImages.map((file, index) => (
                <span
                  key={`${file.name}-${index}`}
                  className="inline-flex items-center gap-2 rounded-full bg-secondary/[0.06] px-3 py-1 text-xs text-secondary"
                >
                  {file.name}
                  <button
                    type="button"
                    onClick={() => removeReviewImage(index)}
                    className="rounded-full text-secondary/50 hover:text-primary"
                    aria-label="Remove selected review image"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-secondary/55">
              {isAuthenticated
                ? "Your review will be visible after admin approval."
                : "Login required to submit photo reviews."}
            </p>
            <button
              type="submit"
              disabled={reviewSubmitting || authLoading}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {reviewSubmitting ? "Submitting..." : "Submit review"}
            </button>
          </div>
        </form>
        <div className="flex flex-col gap-2 border-b border-secondary/10 bg-slate-50/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <label
            htmlFor="review-rating-filter"
            className="text-sm font-semibold text-secondary"
          >
            Filter reviews
          </label>
          <select
            id="review-rating-filter"
            value={reviewRatingFilter ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              setReviewRatingFilter(value ? Number(value) : null);
              setReviewPage(1);
            }}
            disabled={reviewLoading}
            className="h-10 w-full rounded-lg border border-secondary/15 bg-white px-3 text-sm text-secondary outline-none transition focus:border-primary sm:w-56"
          >
            <option value="">All ratings</option>
            {ratingDistribution.map(({ rating, count }) => (
              <option key={rating} value={rating}>
                {rating} {rating === 1 ? "star" : "stars"} ({count})
              </option>
            ))}
          </select>
        </div>
        {reviewLoading ? (
          <div
            className="flex items-center justify-center gap-2 p-8 text-sm text-secondary/60"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="size-4 animate-spin text-primary" />
            Loading reviews...
          </div>
        ) : reviews.length > 0 ? (
          <>
          <div className="divide-y divide-secondary/10">
            {reviews.map((review) => (
              <article key={review.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star
                          key={index}
                          className={`size-3.5 ${
                            index < review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-1 text-sm font-semibold text-secondary">
                      {review.customerName}
                    </p>
                  </div>

                  <time className="text-[11px] text-secondary/50">
                    {new Date(review.createdAt).toLocaleDateString("en-BD", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </div>

                {review.comment && (
                  <p className="mt-2 text-xs text-secondary/70">
                    {review.comment}
                  </p>
                )}

                {Boolean(review.images?.length) && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {review.images?.map((image) => (
                      <button
                        key={image.id}
                        type="button"
                        className="relative size-24 overflow-hidden rounded-lg border border-secondary/10 bg-secondary/[0.04] sm:size-28"
                        aria-label="Review image"
                      >
                        <Image
                          src={getAssetUrl(image.url)}
                          alt={image.altText || "Review image"}
                          fill
                          sizes="112px"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void toggleReviewLike(review)}
                  disabled={likingReviewId === review.id || authLoading}
                  className={`mt-4 inline-flex items-center gap-2 text-sm font-semibold transition ${
                    review.likedByMe ? "text-primary" : "text-secondary/55 hover:text-primary"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <ThumbsUp className={`size-4 ${review.likedByMe ? "fill-current" : ""}`} />
                  {review.likeCount || 0}
                </button>
              </article>
            ))}
          </div>
          <Pagination
            page={reviewPage}
            totalPages={reviewTotalPages}
            total={reviewTotal}
            disabled={reviewLoading}
            onPageChange={setReviewPage}
          />
          </>
        ) : reviewLoadError ? (
          <div className="p-5 text-sm text-rose-600" role="alert">
            Unable to load reviews. Please try again later.
          </div>
        ) : (
          <div className="p-5 text-xs text-secondary/60">
            {reviewRatingFilter
              ? `No approved ${reviewRatingFilter}-star reviews for this product yet.`
              : "No approved reviews for this product yet."}
          </div>
        )}
      </section>

      {/* ==================================================
          Related Products
      ================================================== */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold text-secondary">
            Related Products
          </h2>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
