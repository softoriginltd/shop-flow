"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import Axios from "@/hooks/useAxios";
import useIsHydrated from "@/hooks/useIsHydrated";

export interface NavCategory {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  sortOrder: number;
  status?: string;
  children: NavCategory[];
}

type CategoryApiItem = Omit<NavCategory, "children"> & {
  children?: CategoryApiItem[];
};

const unwrap = (value: unknown): CategoryApiItem[] => {
  const response = value as { data?: unknown; items?: unknown };
  const data = response?.data;
  const list =
    data && typeof data === "object" && "items" in data
      ? (data as { items?: unknown }).items
      : (response?.items ?? data);
  return Array.isArray(list) ? (list as CategoryApiItem[]) : [];
};

const buildTree = (items: CategoryApiItem[]) => {
  const nodes = new Map<string, NavCategory>();
  items
    .filter((item) => item.status === undefined || item.status === "ACTIVE")
    .forEach((item) => nodes.set(item.id, { ...item, children: [] }));

  const roots: NavCategory[] = [];
  nodes.forEach((node) => {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });

  const sort = (list: NavCategory[]) => {
    list.sort(
      (a, b) =>
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name),
    );
    list.forEach((item) => sort(item.children));
  };
  sort(roots);
  return roots;
};

export const useCategoryNavigation = () => {
  const [categories, setCategories] = useState<NavCategory[]>([]);

  useEffect(() => {
    let active = true;
    Axios.get("/categories?status=ACTIVE&limit=100")
      .then((response) => {
        if (active) setCategories(buildTree(unwrap(response.data)));
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return { categories };
};

const CategoryDropdown = ({
  items,
  nested = false,
}: {
  items: NavCategory[];
  nested?: boolean;
}) => (
  <div
    className={
      (nested ? "absolute left-full -top-1" : "absolute left-0 top-full") +
      "z-50 hidden min-w-56  rounded-sm text-primary border border-secondary/10 bg-gray-200 py-1 shadow-xl group-hover:block"
    }
  >
    {items.map((item) => (
      <div key={item.id} className="group/sub relative">
        <Link
          href={"/category/" + item.slug}
          className="flex items-center justify-between gap-5 whitespace-nowrap px-4 py-2.5 text-sm font-medium hover:bg-primary/10 "
        >
          {item.name}
          {item.children.length > 0 && (
            <ChevronDown className="size-4 -rotate-90" />
          )}
        </Link>
        {item.children.length > 0 && (
          <div className="absolute left-full top-0 hidden min-w-56 rounded-2 border border-primary/10 bg-primary py-2 shadow-xl group-hover/sub:block">
            <CategoryDropdown items={item.children} nested />
          </div>
        )}
      </div>
    ))}
  </div>
);

const SidebarCategoryItem = ({
  item,
  onNavigate,
}: {
  item: NavCategory;
  onNavigate: () => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-slate-100 last:border-b-0">
      <div className="flex items-center">
        <Link
          href={`/category/${item.slug}`}
          onClick={onNavigate}
          className="flex-1 px-5 py-3.5 text-sm font-medium text-secondary transition-colors hover:bg-primary/5 hover:text-primary"
        >
          {item.name}
        </Link>
        {item.children.length > 0 && (
          <button
            type="button"
            onClick={() => setIsOpen((value) => !value)}
            aria-label={`${item.name} subcategories`}
            aria-expanded={isOpen}
            className="px-5 py-3.5 text-secondary/60 transition-colors hover:text-primary"
          >
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden bg-slate-50">
          {item.children.map((child) => (
            <Link
              key={child.id}
              href={`/category/${child.slug}`}
              onClick={onNavigate}
              className="block border-t border-slate-100 px-9 py-3 text-sm text-secondary/75 transition-colors hover:bg-primary/5 hover:text-primary"
            >
              {child.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

const CategoryNavbar: React.FC = () => {
  const { categories } = useCategoryNavigation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isMounted = useIsHydrated();
  const pathname = usePathname();

  const navLinkClass = (isActive: boolean) =>
    `flex shrink-0 items-center border-b-2 px-0 text-[15px] font-bold uppercase transition-colors ${
      isActive
        ? "border-primary text-primary"
        : "border-transparent text-white hover:border-primary hover:text-primary"
    }`;

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  return (
    <div className="hidden border border-slate-200 bg-secondary lg:block">
      <div className="container mx-auto px-5 xl:px-8">
        <div className="flex h-11 items-stretch gap-6 overflow-visible">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open shop by category menu"
            aria-expanded={isSidebarOpen}
            className="flex w-40 shrink-0 items-center gap-2 self-center whitespace-nowrap rounded-sm bg-primary px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-primary"
          >
            <Menu className="size-3.5" />
            Shop by category
          </button>
          <Link
            href="/"
            className={navLinkClass(pathname === "/")}
          >
            হোম
          </Link>
          {categories.map((item) => (
            <div key={item.id} className="group relative">
              <Link
                href={"/category/" + item.slug}
                className={`${navLinkClass(pathname === `/category/${item.slug}`)} h-11 gap-1`}
              >
                {item.name}
                {item.children.length > 0 && <ChevronDown className="size-4" />}
              </Link>
              {item.children.length > 0 && (
                <CategoryDropdown items={item.children} />
              )}
            </div>
          ))}
          <Link
            href="/products"
            className={navLinkClass(pathname === "/products")}
          >
            সব পণ্য
          </Link>
          <Link
            href="/contact"
            className={navLinkClass(pathname === "/contact")}
          >
            যোগাযোগ করুন
          </Link>
        </div>
      </div>

      {isMounted &&
        createPortal(
          <div
            className={`fixed inset-0 z-[200] transition-opacity duration-300 ${isSidebarOpen ? "pointer-events-auto bg-slate-950/35 opacity-100" : "pointer-events-none bg-slate-950/0 opacity-0"}`}
            aria-hidden={!isSidebarOpen}
          >
            <button
              type="button"
              aria-label="Close category menu"
              onClick={() => setIsSidebarOpen(false)}
              className="absolute inset-0 h-full w-full cursor-default"
              tabIndex={isSidebarOpen ? 0 : -1}
            />
            <aside
              aria-label="Shop by category"
              className={`relative flex h-[100dvh] w-full max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
            >
              <div className="flex items-center justify-between bg-[#101c2e] px-5 py-4 text-white">
                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide">
                  <Menu className="size-4" />
                  Shop by category
                </div>
                <button
                  type="button"
                  aria-label="Close category menu"
                  onClick={() => setIsSidebarOpen(false)}
                  className="rounded-md p-1.5 transition-colors hover:bg-white/10"
                >
                  <X className="size-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-1">
                <Link
                  href="/products"
                  onClick={() => setIsSidebarOpen(false)}
                  className="block border-b border-slate-100 px-5 py-3.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/5"
                >
                  সব ক্যাটাগরি দেখুন
                </Link>
                {categories.map((item) => (
                  <SidebarCategoryItem
                    key={item.id}
                    item={item}
                    onNavigate={() => setIsSidebarOpen(false)}
                  />
                ))}
              </nav>
            </aside>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default CategoryNavbar;
