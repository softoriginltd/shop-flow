"use client";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  Heart,
  Loader2,
  PackageX,
  Search,
  ChevronDown,
  UserPlus,
  LayoutDashboard,
  LogOut,
  Trash2,
  X,
  ShoppingCart,
} from "lucide-react";
import { HiOutlineAdjustmentsHorizontal } from "react-icons/hi2";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import CategoryNavbar from "./CategoryNavbar";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { clearStoredAuthUser } from "@/lib/auth-storage";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { getGuestWishlist, getWishlistQuantities, removeGuestWishlistItem, removeWishlistQuantity, setWishlistQuantity, type WishlistItem } from "@/lib/wishlist-storage";
import QuantityControl from "@/components/Product/QuantityControl";
import { logoutUser } from "@/services/auth.service";
import Axios from "@/hooks/useAxios";
import {
  notifyWishlistChanged,
  WISHLIST_CHANGE_EVENT,
} from "@/lib/wishlist-events";

type WishlistResponse = {
  items?: WishlistItem[];
  meta?: {
    total?: number;
  };
};

type ApiResponse<T> = T | { data?: T };

const unwrapApiData = <T,>(value: ApiResponse<T>) => {
  const payload = value as { data?: T };
  return payload.data ?? (value as T);
};

const getAssetUrl = (value?: string | null) => {
  if (!value) return "/assets/banner/banner1.png";
  if (/^https?:\/\//i.test(value)) return value;

  const server = process.env.NEXT_PUBLIC_SERVER_URL?.replace(
    /\/api\/v1\/?$/,
    "",
  );

  if (!server) return value.startsWith("/") ? value : `/${value}`;
  return `${server}${value.startsWith("/") ? "" : "/"}${value}`;
};

const SearchBar: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    router.push(
      value ? `/products?search=${encodeURIComponent(value)}` : "/products",
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative z-30 flex h-10 w-full items-center overflow-visible rounded-sm border border-slate-200 bg-white focus-within:border-primary/50 ${className}`}
    >
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search products, brands..."
        className="min-w-0 flex-1 bg-transparent px-3 text-[11px] text-secondary placeholder:text-slate-400 focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Search"
        className="flex h-full w-11 shrink-0 items-center justify-center rounded-r-sm bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Search className="size-4" />
      </button>
    </form>
  );
};

/**
 * Desktop / Large device navbar
 * Layout inspired by 1st reference image:
 * Logo | Search | Wishlist · Sign in
 * + Category strip below
 */
const DesktopNavbar: React.FC = () => {
  const settings = useSiteSettings();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isWishlistDrawerOpen, setIsWishlistDrawerOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [wishlistQuantities, setWishlistQuantities] = useState<Record<string, number>>({});
  const [wishlistTotal, setWishlistTotal] = useState(0);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [deletingWishlistId, setDeletingWishlistId] = useState<string | null>(
    null,
  );

  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, isAuthenticated, logoutLocalUser } = useAuth();

  useEffect(() => setIsMounted(true), []);

  useEffect(() => {
    if (!isWishlistDrawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isWishlistDrawerOpen]);

  const loadWishlist = async (showLoader = true) => {
    const guestItems = getGuestWishlist();
    if (!isAuthenticated) {
      setWishlistItems(guestItems);
      setWishlistTotal(guestItems.length);
      const savedQuantities = getWishlistQuantities();
      setWishlistQuantities(Object.fromEntries(guestItems.map((item) => [item.productId, savedQuantities[item.productId] || 1])));
      return;
    }

    if (showLoader) {
      setIsWishlistLoading(true);
    }

    try {
      const response = await Axios.get<ApiResponse<WishlistResponse>>(
        "/wishlist?limit=100",
        { withCredentials: true },
      );
      const payload = unwrapApiData(response.data);
      const serverItems = payload.items || [];
      const serverProductIds = new Set(serverItems.map((item) => item.productId));
      const guestOnlyItems = guestItems.filter((item) => !serverProductIds.has(item.productId));
      const items = [
        ...serverItems,
        ...guestOnlyItems,
      ];

      setWishlistItems(items);
      setWishlistTotal(Number(payload.meta?.total ?? serverItems.length) + guestOnlyItems.length);
      const savedQuantities = getWishlistQuantities();
      setWishlistQuantities(Object.fromEntries(items.map((item) => [item.productId, savedQuantities[item.productId] || 1])));
    } catch (error) {
      setWishlistItems(guestItems);
      setWishlistTotal(guestItems.length);
      const savedQuantities = getWishlistQuantities();
      setWishlistQuantities(Object.fromEntries(guestItems.map((item) => [item.productId, savedQuantities[item.productId] || 1])));
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (isWishlistDrawerOpen && status !== 401) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "Unable to load wishlist.";
        toast.error(message, { position: "top-right" });
      }
    } finally {
      if (showLoader) {
        setIsWishlistLoading(false);
      }
    }
  };

  const openWishlistDrawer = () => {
    setIsWishlistDrawerOpen(true);
    void loadWishlist();
  };

  const removeWishlistItem = async (item: WishlistItem) => {
    if (deletingWishlistId) return;
    setDeletingWishlistId(item.id);

    if (item.id.startsWith("guest:")) {
      removeGuestWishlistItem(item.id);
      removeWishlistQuantity(item.productId);
      setWishlistItems((current) => current.filter((saved) => saved.id !== item.id));
      setWishlistTotal((current) => Math.max(current - 1, 0));
      setDeletingWishlistId(null);
      notifyWishlistChanged();
      toast.success("Removed from wishlist.", { position: "top-right" });
      return;
    }

    try {
      await Axios.delete(`/wishlist/${item.id}`, { withCredentials: true });
      removeWishlistQuantity(item.productId);
      setWishlistItems((current) =>
        current.filter((wishlistItem) => wishlistItem.id !== item.id),
      );
      setWishlistTotal((current) => Math.max(current - 1, 0));
      notifyWishlistChanged();
      toast.success("Removed from wishlist.", { position: "top-right" });
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Unable to remove wishlist item.";
      toast.error(message, { position: "top-right" });
    } finally {
      setDeletingWishlistId(null);
    }
  };

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadWishlist(false);
    }, 0);

    const handleWishlistChange = () => {
      void loadWishlist(false);
    };

    window.addEventListener(WISHLIST_CHANGE_EVENT, handleWishlistChange);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(WISHLIST_CHANGE_EVENT, handleWishlistChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logoutUser();
      clearStoredAuthUser();
      logoutLocalUser();
      setIsProfileOpen(false);
      toast.success("Logged out successfully", { position: "top-right" });
      router.push("/login");
    } catch (error) {
      clearStoredAuthUser();
      logoutLocalUser();
      setIsProfileOpen(false);
      const message = error instanceof Error ? error.message : "Logout failed";
      toast.error(message, { position: "top-right" });
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <div className="hidden border-b border-slate-100 bg-white lg:block">
        <div className="container mx-auto px-5 xl:px-8">
          <div className="flex h-[72px] items-center gap-3">
            {/* Brand Logo */}
            <Link href="/" className="flex shrink-0 items-center gap-2">
              {settings.logo && (
                <Image
                  className="h-20 w-20 object-contain"
                  width={66}
                  height={46}
                  src={settings.logo}
                  onError={(event) => {
                    event.currentTarget.src = "/assets/logo/shopflow-logo.png";
                  }}
                  alt={settings.siteName || "Store logo"}
                />
              )}
              {settings.siteName && (
                <div className="flex flex-col">
                  <span className="text-xl font-bold leading-tight tracking-tight text-secondary">
                    {settings.siteName === "Shop Flow" ? (
                      <>
                        Shop <span className="text-primary">Flow</span>
                      </>
                    ) : (
                      settings.siteName
                    )}
                  </span>
                </div>
              )}
            </Link>

            {/* Desktop Search Bar */}
            <div className="mx-auto flex-1 max-w-[590px]">
              <SearchBar />
            </div>

            {/* Right Controls — Wishlist · Sign in */}
            <div className="flex shrink-0 items-center gap-2">
  
              {/* Wishlist */}
              <button
                type="button"
                aria-label="Open wishlist"
                onClick={openWishlistDrawer}
                className="relative flex min-w-14 flex-col items-center gap-1 px-2.5 py-1.5 text-secondary transition-colors hover:text-primary"
              >
                <Heart className="size-[22px] stroke-[1.6]" />
                <span className="text-[11px] font-medium">Wishlist</span>
                {wishlistTotal > 0 && (
                  <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white">
                    {wishlistTotal > 99 ? "99+" : wishlistTotal}
                  </span>
                )}
              </button>

              {/* Profile / Sign in */}
              <div
                className="relative"
                ref={profileRef}
                onMouseEnter={() => isAuthenticated && setIsProfileOpen(true)}
                onMouseLeave={() => isAuthenticated && setIsProfileOpen(false)}
              >
                <button
                  type="button"
                  aria-label="User profile menu"
                  aria-expanded={isProfileOpen}
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  className="flex min-w-14 flex-col items-center gap-1 px-2.5 py-1.5 text-secondary transition-colors hover:text-primary"
                >
                  {isAuthenticated ? (
                    <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-primary/15 bg-primary/10 text-xs font-semibold text-primary">
                      {user?.avatar && user.avatar !== "Null" ? (
                        <Image
                          src={user.avatar}
                          alt={user.name || "User avatar"}
                          width={28}
                          height={28}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                  ) : (
                    <User className="size-[22px] stroke-[1.6]" />
                  )}
                  <span className="text-[11px] font-medium">
                    {isAuthenticated ? "Account" : "Sign in"}
                  </span>
                </button>

                {/* Profile Dropdown - Logged Out */}
                {isProfileOpen && !isAuthenticated && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                    <Link
                      href="/login"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 px-3.5 py-2 text-sm font-medium text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      <User className="h-4 w-4 text-muted-foreground" />
                      Login
                    </Link>
                    <div className="my-1 border-t border-gray-300" />
                    <Link
                      href="/registration"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 px-3.5 py-2 text-sm font-medium text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      <UserPlus className="h-4 w-4 text-muted-foreground" />
                      Registration
                    </Link>
                  </div>
                )}

                {/* Profile Dropdown - Logged In */}
                {isProfileOpen && isAuthenticated && (
                  <div className="absolute right-0 top-full z-50 w-52 overflow-hidden rounded-xl border-2 border-primary-300 bg-white py-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3.5 py-2">
                      <p className="text-sm font-semibold text-secondary">
                        {user?.name || "User"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user?.email}
                      </p>
                    </div>
                    <div className="my-1 border-t border-gray-300" />
                    <Link
                      href="/dashboard"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 px-3.5 py-2 text-sm font-medium text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="flex w-full items-center gap-3 px-3.5 py-2 text-left text-sm font-medium text-secondary transition-colors hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4 text-muted-foreground" />
                      {isLoggingOut ? "Logging out..." : "Logout"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Category Strip */}
        <CategoryNavbar />
      </div>

      {/* Wishlist Drawer (rendered outside transformed header/layout containers) */}
      {isMounted && createPortal(<div
        className={cn(
          "fixed inset-0 z-[120] overflow-x-hidden transition-all duration-300",
          isWishlistDrawerOpen
            ? "pointer-events-auto bg-black/40 opacity-100"
            : "pointer-events-none bg-black/0 opacity-0",
        )}
        aria-hidden={!isWishlistDrawerOpen}
      >
        <button
          type="button"
          aria-label="Close wishlist drawer"
          onClick={() => setIsWishlistDrawerOpen(false)}
          className="absolute inset-0 h-full w-full cursor-default"
        />

        <aside
          className={cn(
            "absolute right-0 top-0 flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-white shadow-2xl transition-transform duration-300 ease-in-out",
            isWishlistDrawerOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="shrink-0 border-b px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-secondary">Wishlist</h2>
                <p className="text-sm text-muted-foreground">
                  {wishlistTotal.toLocaleString()} saved products
                </p>
              </div>
              <button
                type="button"
                aria-label="Close wishlist"
                onClick={() => setIsWishlistDrawerOpen(false)}
                className="rounded-full p-2 text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <X className="size-5" />
              </button>
            </div>
            {wishlistItems.length > 0 && (
              <Link
                href="/wishlist/checkout"
                onClick={() => setIsWishlistDrawerOpen(false)}
                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
              >
                <ShoppingCart className="size-4" />
                সবগুলো পণ্য একসাথে অর্ডার করুন
              </Link>
            )}
          </div>

          {isWishlistLoading ? (
            <div className="flex flex-1 items-center justify-center text-muted-foreground">
              <Loader2 className="mr-2 size-5 animate-spin" />
              Loading wishlist...
            </div>
          ) : wishlistItems.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <PackageX className="mb-4 size-12 text-primary" />
              <h3 className="text-lg font-semibold text-secondary">
                Wishlist is empty
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Add products from product details page.
              </p>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
              <div className="space-y-3">
                {wishlistItems.map((item) => {
                  const price = Number(
                    item.product.salePrice ?? item.product.price,
                  );
                  const quantity = wishlistQuantities[item.productId] || 1;

                  return (
                    <div
                      key={item.id}
                      className="flex gap-3 rounded-xl border border-secondary/10 p-3"
                    >
                      <Link
                        href={`/product/${item.product.slug}`}
                        onClick={() => setIsWishlistDrawerOpen(false)}
                        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted"
                      >
                        <Image
                          src={getAssetUrl(item.product.thumbnail)}
                          alt={item.product.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/product/${item.product.slug}`}
                          onClick={() => setIsWishlistDrawerOpen(false)}
                          className="line-clamp-2 text-sm font-semibold text-secondary transition-colors hover:text-primary"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.product.sku}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                          <p className="text-sm font-bold text-primary">
                            ৳{price.toLocaleString("bn-BD")}
                          </p>
                          <QuantityControl
                            quantity={wishlistQuantities[item.productId] || 1}
                            onChange={(quantity) => {
                              setWishlistQuantity(item.productId, quantity);
                              setWishlistQuantities((current) => ({ ...current, [item.productId]: quantity }));
                            }}
                          />
                        </div>
                        {quantity > 1 && <p className="mt-1 text-xs text-secondary/60">এই পণ্যের মোট: ৳{(price * quantity).toLocaleString("bn-BD")}</p>}
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${item.product.name} from wishlist`}
                        onClick={() => void removeWishlistItem(item)}
                        disabled={deletingWishlistId === item.id}
                        className="self-start rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingWishlistId === item.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>, document.body)}
    </>
  );
};

export default DesktopNavbar;
