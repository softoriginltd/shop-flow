"use client";

import BrandSelect from '@/components/ui/BrandSelect';
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Filter,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Axios from "@/hooks/useAxios";
import ProductCard from "@/components/Home/ProductCard";
import type { HomeProduct } from "@/components/Home/productData";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ProductBanner from "@/components/ProductBanner/ProductBanner";

type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice?: number | null;
  category?: { name?: string } | null;
  thumbnail?: { url?: string | null } | null;
  images?: { url?: string | null }[];
  stockStatus?: HomeProduct["stockStatus"];
};
type Option = {
  id: string;
  name: string;
  slug?: string;
  parentId?: string | null;
  sortOrder?: number;
  children?: Option[];
};
const MAX_PRICE = 1_000_000;
const unwrap = (x: unknown) => {
  const p = x as { data?: unknown; items?: unknown };
  const d = p?.data;
  return (
    d && typeof d === "object" && "items" in d
      ? (d as { items?: unknown }).items
      : (p?.items ?? d ?? [])
  ) as unknown;
};
const buildCategoryTree = (items: Option[]) => {
  const nodes = new Map<string, Option>();
  items.forEach((item) => nodes.set(item.id, { ...item, children: [] }));
  const roots: Option[] = [];
  nodes.forEach((item) => {
    const parent = item.parentId ? nodes.get(item.parentId) : undefined;
    if (parent) parent.children!.push(item);
    else roots.push(item);
  });
  const sort = (list: Option[]) => {
    list.sort(
      (a, b) =>
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name),
    );
    list.forEach((item) => sort(item.children || []));
  };
  sort(roots);
  return roots;
};
const findCategory = (items: Option[], slug?: string): Option | undefined => {
  for (const item of items) {
    if (item.slug === slug) return item;
    const found = findCategory(item.children || [], slug);
    if (found) return found;
  }
  return undefined;
};
const image = (value?: string | null) => {
  if (!value) return "/assets/banner/banner1.png";
  if (/^https?:\/\//i.test(value)) return value;
  const server = process.env.NEXT_PUBLIC_SERVER_URL?.replace(
    /\/api\/v1\/?$/,
    "",
  );
  return `${server}${value.startsWith("/") ? "" : "/"}${value}`;
};
const map = (p: ApiProduct): HomeProduct => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  price: Number(p.salePrice ?? p.price),
  originalPrice:
    p.salePrice && Number(p.salePrice) < Number(p.price)
      ? Number(p.price)
      : undefined,
  image: image(p.thumbnail?.url || p.images?.[0]?.url),
  category: p.category?.name || "All",
  rating: 0,
  reviews: 0,
  sales: 0,
  stockStatus: p.stockStatus,
});
function CategoryTree({
  items,
  selectedId,
  onSelect,
}: {
  items: Option[];
  selectedId: string;
  onSelect: (item: Option) => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const render = (list: Option[], level = 0): React.ReactNode =>
    list.map((item) => {
      const children = item.children || [];
      const open = expanded.has(item.id);
      return (
        <div key={item.id}>
          <div className="flex items-center gap-1">
            {children.length > 0 ? (
              <button
                type="button"
                aria-label={"Toggle " + item.name}
                onClick={() =>
                  setExpanded((current) => {
                    const next = new Set(current);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-secondary/60 hover:bg-primary/10 hover:text-primary"
              >
                <ChevronDown
                  className={
                    open
                      ? "size-4 rotate-180 transition-transform"
                      : "size-4 transition-transform"
                  }
                />
              </button>
            ) : (
              <span className="size-7 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => onSelect(item)}
              className={
                selectedId === item.id
                  ? "min-w-0 flex-1 rounded-lg py-1.5 text-left text-sm font-semibold text-primary"
                  : "min-w-0 flex-1 rounded-lg py-1.5 text-left text-sm text-secondary/75 transition-colors hover:text-primary"
              }
              style={{ paddingLeft: level * 12 }}
            >
              {item.name}
            </button>
          </div>
          {children.length > 0 && open && (
            <div>{render(children, level + 1)}</div>
          )}
        </div>
      );
    });
  return <div className="space-y-0.5">{render(items)}</div>;
}
export default function ProductsPage({
  categorySlug,
}: {
  categorySlug?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const querySearch = searchParams.get("search") || "";
  const [items, setItems] = useState<HomeProduct[]>([]),
    [categories, setCategories] = useState<Option[]>([]),
    [brands, setBrands] = useState<Option[]>([]),
    [category, setCategory] = useState(""),
    [brand, setBrand] = useState(""),
    [sort, setSort] = useState("newest"),
    [minPrice, setMinPrice] = useState(0),
    [maxPrice, setMaxPrice] = useState(MAX_PRICE),
    [availability, setAvailability] = useState(""),
    [categoryName, setCategoryName] = useState("সব পণ্য"),
    [loading, setLoading] = useState(true),
    [mobileFilters, setMobileFilters] = useState(false);
  const search = querySearch;
  const setSearch = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value.trim()) params.set("search", value);
    else params.delete("search");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };
  useEffect(() => {
    let active = true;
    Axios.get("/categories?limit=100")
      .then((r) => {
        const list = buildCategoryTree(unwrap(r.data) as Option[]);
        if (!active) return;
        setCategories(list);
        if (categorySlug) {
          const found = findCategory(list, categorySlug);
          setCategory(found?.id || "");
          setCategoryName(found?.name || categorySlug.replaceAll("-", " "));
        }
      })
      .catch(() => {});
    Axios.get("/brands?limit=100")
      .then((r) => {
        if (active) setBrands(unwrap(r.data) as Option[]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [categorySlug]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    const query = new URLSearchParams({
      status: "PUBLISHED",
      limit: "100",
      sortBy: sort,
    });
    if (search.trim()) query.set("search", search.trim());
    if (category) query.set("categoryId", category);
    if (brand) query.set("brandId", brand);
    if (availability) query.set("stockStatus", availability);
    query.set("minPrice", String(minPrice));
    query.set("maxPrice", String(maxPrice));
    const loadingTimeout = window.setTimeout(() => {
      if (!active) return;
      setItems([]);
      setLoading(false);
    }, 12000);
    const requestTimeout = window.setTimeout(() => {
      Axios.get(`/products?${query}`)
        .then((r) => {
          if (!active) return;
          const mapped = (unwrap(r.data) as ApiProduct[]).map(map);
          setItems(mapped);
        })
        .catch(() => {
          if (active) setItems([]);
        })
        .finally(() => {
          window.clearTimeout(loadingTimeout);
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(requestTimeout);
      window.clearTimeout(loadingTimeout);
    };
  }, [availability, brand, category, maxPrice, minPrice, search, sort]);
  const count = useMemo(() => items.length, [items]);
  const clear = () => {
    setSearch("");
    setCategory(categorySlug ? category : "");
    setBrand("");
    setAvailability("");
    setSort("newest");
    setMinPrice(0);
    setMaxPrice(MAX_PRICE);
  };
  const filters = (
    <div className="space-y-6">
      <FilterGroup title="Category">
        <CategoryTree
          items={categories}
          selectedId={category}
          onSelect={(item) => {
            setCategory(item.id);
            setCategoryName(item.name);
          }}
        />
      </FilterGroup>
      <FilterGroup title="Brand">
        <BrandSelect
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none"
        >
          <option value="">All brands</option>
          {brands.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </BrandSelect>
      </FilterGroup>
      <FilterGroup title="Sort by">
        <BrandSelect
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none"
        >
          <option value="newest">Newest first</option>
          <option value="name_asc">Name A-Z</option>
          <option value="price_low">Price: low to high</option>
          <option value="price_high">Price: high to low</option>
        </BrandSelect>
      </FilterGroup>
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h3 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-secondary">
          Price Range
        </h3>
        <div className="space-y-4 px-4 py-4">
          <div className="relative h-7">
            <div className="absolute left-2 right-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
            <div
              className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary"
              style={{
                left: `calc(${(minPrice / MAX_PRICE) * 100}% + ${8 - (minPrice / MAX_PRICE) * 16}px)`,
                right: `calc(${((MAX_PRICE - maxPrice) / MAX_PRICE) * 100}% + ${8 - ((MAX_PRICE - maxPrice) / MAX_PRICE) * 16}px)`,
              }}
            />
            <input
              type="range"
              min={0}
              max={MAX_PRICE}
              step={1000}
              value={minPrice}
              onChange={(event) =>
                setMinPrice(Math.min(Number(event.target.value), maxPrice))
              }
              aria-label="Minimum price"
              className={`price-range-input absolute inset-0 z-10 w-full ${minPrice > MAX_PRICE - 20_000 ? "z-30" : ""}`}
            />
            <input
              type="range"
              min={0}
              max={MAX_PRICE}
              step={1000}
              value={maxPrice}
              onChange={(event) =>
                setMaxPrice(Math.max(Number(event.target.value), minPrice))
              }
              aria-label="Maximum price"
              className="price-range-input absolute inset-0 z-20 w-full"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="flex h-9 min-w-0 flex-1 items-center justify-center border border-slate-200 px-2">
              <span className="sr-only">Minimum price</span>
              <input
                type="number"
                min={0}
                max={maxPrice}
                value={minPrice}
                onChange={(event) => {
                  const value = event.currentTarget.valueAsNumber;
                  if (Number.isFinite(value)) {
                    setMinPrice(Math.max(0, Math.min(value, maxPrice)));
                  }
                }}
                className="w-full min-w-0 bg-transparent text-center text-sm text-secondary outline-none"
              />
            </label>
            <label className="flex h-9 min-w-0 flex-1 items-center justify-center border border-slate-200 px-2">
              <span className="sr-only">Maximum price</span>
              <input
                type="number"
                min={minPrice}
                max={MAX_PRICE}
                value={maxPrice}
                onChange={(event) => {
                  const value = event.currentTarget.valueAsNumber;
                  if (Number.isFinite(value)) {
                    setMaxPrice(Math.min(MAX_PRICE, Math.max(value, minPrice)));
                  }
                }}
                className="w-full min-w-0 bg-transparent text-center text-sm text-secondary outline-none"
              />
            </label>
          </div>
        </div>
      </section>
      <FilterGroup title="Availability">
        <div className="space-y-2 text-sm">
          {[
            ["", "All stock"],
            ["AVAILABLE", "Available"],
            ["LOW_STOCK", "Low stock"],
            ["OUT_OF_STOCK", "Out of stock"],
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-2 text-secondary/75"
            >
              <input
                type="radio"
                name="availability"
                checked={availability === value}
                onChange={() => setAvailability(value)}
                className="accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </FilterGroup>
      <button
        type="button"
        onClick={clear}
        className="text-sm font-medium text-primary hover:underline"
      >
        Clear all filters
      </button>
    </div>
  );
  return (
    <div className="bg-[var(--brand-accent)]">
      <div>
        <ProductBanner></ProductBanner>
      </div>
      <main
        className="mx-auto container px-4 py-8 sm:px-6 lg:py-10"
        translate="no"
      >
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-primary">
              Shop Flow
            </p>
            <h1 className="mt-1 text-3xl font-bold capitalize text-secondary">
              {categoryName}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              আপনার পছন্দের পণ্য খুঁজে নিন।
            </p>
          </div>
          <div className="text-sm text-muted-foreground">{count} products</div>
        </div>
        <div className="flex items-center gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFilters(true)}
            className="flex h-10 items-center gap-2 rounded-lg border bg-white px-4 text-sm font-medium"
          >
            <SlidersHorizontal className="size-4" />
            Filters
          </button>
        </div>
        <div className="mt-5 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden rounded-2xl border bg-white p-5 shadow-sm lg:block">
            <div className="mb-5 flex items-center gap-2 border-b pb-4">
              <Filter className="size-4 text-primary" />
              <h2 className="font-semibold text-secondary">Filter products</h2>
            </div>
            {filters}
          </aside>
          <section className="min-w-0">
            <div className="mb-5 hidden items-center justify-between gap-3 rounded-xl border bg-white p-3 shadow-sm sm:flex">
              <div className="flex flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2">
                <Search className="size-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by product name..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>
            <div className="mb-5 flex items-center gap-2 rounded-lg border bg-white px-3 py-2 sm:hidden">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
            {loading && !items.length ? (
              <div className="flex min-h-64 items-center justify-center text-muted-foreground">
                <Loader2 className="mr-2 size-5 animate-spin" />
                Products loading...
              </div>
            ) : items.length ? (
              <div className="relative">
                {loading && (
                  <div
                    className="absolute right-2 top-2 z-10 rounded-full bg-white/90 p-2 shadow-sm"
                    aria-label="Products loading"
                  >
                    <Loader2 className="size-4 animate-spin text-primary" />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {items.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border bg-white py-20 text-center text-muted-foreground">
                কোনো product পাওয়া যায়নি।
              </div>
            )}
          </section>
        </div>
        {mobileFilters && (
          <div
            className="fixed inset-0 z-50 bg-secondary/30 lg:hidden"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setMobileFilters(false);
            }}
          >
            <aside className="h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5 shadow-xl">
              <div className="mb-6 flex items-center justify-between border-b pb-4">
                <h2 className="font-semibold text-secondary">
                  Filter products
                </h2>
                <button type="button" onClick={() => setMobileFilters(false)}>
                  <X className="size-5" />
                </button>
              </div>
              {filters}
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-secondary">{title}</h3>
      {children}
    </div>
  );
}
