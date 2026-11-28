"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import {
  Menu,
  X,
  Check,
  Heart,
  User,
  Loader2,
  PackageX,
  Search,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Trash2,
  ShoppingCart,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { changeGoogleLanguage } from "@/components/GoogleTranslate/GoogleTranslate";

import {
  useCategoryNavigation,
  type NavCategory,
} from "./CategoryNavbar";
import MobileBottomBar from "./Mobilebottombar";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { clearStoredAuthUser } from "@/lib/auth-storage";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { getGuestWishlist, getWishlistQuantities, removeGuestWishlistItem, removeWishlistQuantity, setWishlistQuantity, type WishlistItem } from "@/lib/wishlist-storage";
import QuantityControl from "@/components/Product/QuantityControl";
import useIsHydrated from "@/hooks/useIsHydrated";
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

const MobileCategoryItem = ({
  item,
  level = 0,
  closeMenu,
}: {
  item: NavCategory;
  level?: number;
  closeMenu: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const hasChildren = item.children.length > 0;
  return (
    <div className="border-b border-secondary/5">
      <div className="flex items-center justify-between">
        <Link
          href={"/category/" + item.slug}
          onClick={() => !hasChildren && closeMenu()}
          className="min-w-0 flex-1 px-4 py-3.5 text-[15px] font-medium text-secondary transition-colors hover:text-primary"
          style={{ paddingLeft: 16 + level * 16 }}
        >
          {item.name}
        </Link>
        {hasChildren && (
          <button
            type="button"
            aria-label={"Toggle " + item.name}
            onClick={() => setOpen((value) => !value)}
            className="px-4 py-3.5 text-secondary/60"
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                open && "rotate-180 text-primary",
              )}
            />
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className="bg-primary/5">
          {item.children.map((child) => (
            <MobileCategoryItem
              key={child.id}
              item={child}
              level={level + 1}
              closeMenu={closeMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const SearchBar: React.FC<{ className?: string; onSearch?: () => void }> = ({
  className = "",
  onSearch,
}) => {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    router.push(
      value ? `/products?search=${encodeURIComponent(value)}` : "/products",
    );
    onSearch?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex items-center w-full rounded-full border border-secondary/15 bg-white overflow-hidden shadow-sm focus-within:border-primary/40 transition-colors ${className}`}
    >
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search..."
        className="w-full bg-transparent px-4 py-2.5 text-sm text-secondary placeholder-secondary/40 focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Search"
        className="shrink-0 m-1 p-2.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
      >
        <Search className="w-4 h-4" />
      </button>
    </form>
  );
};

/**
 * Mobile navbar
 * Layout inspired by 2nd reference image:
 * - Top: Logo + Login / Register (or account)
 * - Always-visible search bar + category sidebar trigger
 * - Sidebar drawer for categories
 * - Bottom tab bar: Home / Category / Cart / Wishlist / Profile (or WhatsApp)
 */
const MobileNavbar: React.FC = () => {
  const settings = useSiteSettings();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isMounted = useIsHydrated();
  const { categories: navCategories } = useCategoryNavigation();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState<"বাংলা" | "English">("বাংলা");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isWishlistDrawerOpen, setIsWishlistDrawerOpen] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [wishlistQuantities, setWishlistQuantities] = useState<Record<string, number>>({});
  const [wishlistTotal, setWishlistTotal] = useState(0);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [deletingWishlistId, setDeletingWishlistId] = useState<string | null>(
    null,
  );

  const profileRef = useRef<HTMLDivElement>(null);
  const languageRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading, logoutLocalUser } = useAuth();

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
      if (
        languageRef.current &&
        !languageRef.current.contains(e.target as Node)
      ) {
        setIsLanguageOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const syncLanguage = (event: Event) => {
      const language = (event as CustomEvent<"bn" | "en">).detail;
      setSelectedLang(language === "en" ? "English" : "বাংলা");
    };
    window.addEventListener("google-language-change", syncLanguage);
    return () =>
      window.removeEventListener("google-language-change", syncLanguage);
  }, []);

  const selectLanguage = (language: "বাংলা" | "English") => {
    setSelectedLang(language);
    setIsLanguageOpen(false);
    changeGoogleLanguage(language === "English" ? "en" : "bn");
  };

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
      {/* Mobile Header — visible only below lg */}
      <div className="border-b border-slate-100 bg-white lg:hidden">
        <div className="space-y-3 px-4 py-3">
          {/* Logo + account actions */}
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex min-w-0 items-center gap-2">
              {settings.logo && (
                <Image
                  className="h-11 w-11 shrink-0 object-contain"
                  width={44}
                  height={44}
                  src={settings.logo}
                  onError={(event) => {
                    event.currentTarget.src = "/assets/logo/shopflow-logo.png";
                  }}
                  alt={settings.siteName || "Store logo"}
                />
              )}
              {settings.siteName && (
                <span className="truncate text-lg font-bold tracking-tight text-secondary">
                  {settings.siteName}
                </span>
              )}
            </Link>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              {isAuthLoading ? (
                <div className="flex size-9 items-center justify-center" aria-label="Loading account">
                  <span className="size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                </div>
              ) : !isAuthenticated ? (
                <div className="flex shrink-0 items-center">
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setIsProfileOpen((previous) => !previous)}
                    aria-expanded={isProfileOpen}
                    aria-label="Sign in"
                    className="flex items-center gap-1 rounded-md px-2 py-1.5 text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    <User className="size-4" />
                    <span className="text-xs font-semibold">Sign in</span>
                  </button>
                  {isProfileOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-xl">
                      <Link
                        href="/login"
                        onClick={() => setIsProfileOpen(false)}
                        className="block px-3.5 py-2 text-sm font-medium text-secondary hover:bg-primary/10 hover:text-primary"
                      >
                        Sign in
                      </Link>
                      <Link
                        href="/registration"
                        onClick={() => setIsProfileOpen(false)}
                        className="block px-3.5 py-2 text-sm font-medium text-secondary hover:bg-primary/10 hover:text-primary"
                      >
                        Register
                      </Link>
                    </div>
                  )}
                </div>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    aria-label="User profile"
                    aria-expanded={isProfileOpen}
                    onClick={() => setIsProfileOpen((prev) => !prev)}
                    className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-primary/5 text-secondary transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {user?.avatar && user.avatar !== "Null" ? (
                      <Image
                        src={getAssetUrl(user.avatar)}
                        alt="User profile"
                        width={36}
                        height={36}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-primary">
                        {(user?.name || "U").charAt(0).toUpperCase()}
                      </span>
                    )}
                  </button>

                  {isProfileOpen && isAuthenticated && (
                    <div className="absolute right-0 top-full z-50 mt-1 w-64 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-xl">
                      <div className="flex items-center gap-3 px-3.5 py-3">
                        {user?.avatar && user.avatar !== "Null" ? (
                          <Image
                            src={getAssetUrl(user.avatar)}
                            alt=""
                            width={40}
                            height={40}
                            className="size-10 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                            {(user?.name || "U").charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-secondary">
                            {user?.name || "User"}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {user?.email}
                          </span>
                          {user?.phone && (
                            <span className="block truncate text-xs text-muted-foreground">
                              {user.phone}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="my-1 border-t" />
                      <Link
                        href="/dashboard"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-secondary hover:bg-primary/10"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-sm font-medium text-secondary hover:bg-primary/10"
                      >
                        <LogOut className="h-4 w-4" />
                        {isLoggingOut ? "Logging out..." : "Logout"}
                      </button>
                    </div>
                  )}
                </div>
                </div>
              )}
              <div className="relative shrink-0" ref={languageRef}>
              <button
                type="button"
                onClick={() => setIsLanguageOpen((previous) => !previous)}
                aria-expanded={isLanguageOpen}
                aria-label="Select language"
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-secondary transition-colors hover:bg-primary/10"
              >
                {selectedLang}
                <ChevronDown className={`size-3.5 transition-transform ${isLanguageOpen ? "rotate-180" : ""}`} />
              </button>
              {isLanguageOpen && (
                <div className="absolute right-0 top-full z-50 mt-1 w-28 overflow-hidden rounded-lg border border-gray-100 bg-white py-1 shadow-xl">
                  {(["বাংলা", "English"] as const).map((language) => (
                    <button
                      key={language}
                      type="button"
                      onClick={() => selectLanguage(language)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-secondary hover:bg-primary/10"
                    >
                      {language}
                      {selectedLang === language && <Check className="size-3.5 text-primary" />}
                    </button>
                  ))}
                </div>
              )}
              </div>
            </div>
          </div>

          {/* Search + category sidebar */}
          <div className="flex items-center gap-2">
            <SearchBar className="flex-1" />
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-secondary/15 text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
              aria-label="Open category menu"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Drawer */}
      {isMounted &&
        createPortal(
        <div
          className={`fixed inset-0 z-[200] lg:hidden transition-opacity duration-300 ${isMobileMenuOpen ? "pointer-events-auto bg-slate-950/35 opacity-100" : "pointer-events-none bg-slate-950/0 opacity-0"}`}
          aria-hidden={!isMobileMenuOpen}
        >
          <button
            type="button"
            aria-label="Close category menu"
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default"
            tabIndex={isMobileMenuOpen ? 0 : -1}
          />
          <aside
            aria-label="Category menu"
            className={`relative flex h-[100dvh] w-[86%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
          >
          <div className="flex items-center justify-between border-b border-secondary/10 px-4 py-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close menu"
              className="p-2 -ml-2 text-secondary hover:bg-primary/10 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2"
            >
              {settings.logo && (
                <Image
                  className="w-10 h-auto"
                  width={40}
                  height={40}
                  src={settings.logo}
                  onError={(event) => {
                    event.currentTarget.src =
                      "/assets/logo/shopflow-logo.png";
                  }}
                  alt={settings.siteName || "Store logo"}
                />
              )}
              {settings.siteName && (
                <span className="text-lg font-bold tracking-tight text-secondary">
                  {settings.siteName}
                </span>
              )}
            </Link>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Open wishlist"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  openWishlistDrawer();
                }}
                className="p-2 text-secondary hover:bg-primary/10 rounded-lg transition-colors"
              >
                <Heart className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pb-6">
            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block border-b border-secondary/5 px-4 py-3.5 text-[15px] font-medium text-secondary transition-colors hover:text-primary"
            >
              হোম
            </Link>
            {navCategories.map((item) => (
              <MobileCategoryItem
                key={item.id}
                item={item}
                closeMenu={() => setIsMobileMenuOpen(false)}
              />
            ))}
            <Link
              href="/products"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block border-b border-secondary/5 px-4 py-3.5 text-[15px] font-medium text-secondary transition-colors hover:text-primary"
            >
              সব পণ্য
            </Link>
            <Link
              href="/contact"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block border-b border-secondary/5 px-4 py-3.5 text-[15px] font-medium text-secondary transition-colors hover:text-primary"
            >
              যোগাযোগ করুন
            </Link>
          </div>
          </aside>
        </div>,
        document.body,
      )}

      {/* Fixed Mobile Bottom Tab Bar */}
      <MobileBottomBar
        onCategoryClick={() => setIsMobileMenuOpen(true)}
        onWishlistClick={openWishlistDrawer}
        whatsappNumber={settings.whatsappNumber}
      />

      {/* Wishlist Drawer is portaled so it stays fixed while the page is scrolled. */}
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

export default MobileNavbar;
