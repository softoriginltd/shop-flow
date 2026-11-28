"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { AxiosError } from "axios";
import {
  ArrowRight,
  Eye,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlink2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";

import Axios from "@/hooks/useAxios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/common/Pagination";

type SeoTargetType = "product" | "category" | "brand";

type SeoItem = {
  id: string;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  canonical: string | null;
  ogImage: string | null;
  robots: string | null;
  jsonLd: unknown;
  createdAt: string;
  updatedAt: string;
};

type Meta = {
  total: number;
  page: number;
  limit: number;
  totalPage: number;
};

type SeoListResponse = {
  items: SeoItem[];
  meta: Meta;
};

type ApiResponse<T> = T | { data: T };

type ProductOption = {
  id: string;
  name: string;
  slug: string;
  sku: string;
};

type BasicOption = {
  id: string;
  name: string;
};

type SeoForm = {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  canonical: string;
  ogImage: string;
  robots: string;
  jsonLd: string;
  targetType: SeoTargetType | "";
  targetId: string;
};

const emptyForm: SeoForm = {
  metaTitle: "",
  metaDescription: "",
  keywords: "",
  canonical: "",
  ogImage: "",
  robots: "",
  jsonLd: "",
  targetType: "",
  targetId: "",
};

const errorMessage = (error: unknown) =>
  (error as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Request failed";

const unwrapItems = (value: unknown) => {
  const payload = value as { data?: unknown; items?: unknown };

  if (payload?.data && typeof payload.data === "object" && "items" in payload.data) {
    return (payload.data as { items?: unknown }).items ?? [];
  }

  return payload?.items ?? payload?.data ?? [];
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const stringifyJsonLd = (value: unknown) => {
  if (value === null || typeof value === "undefined") return "";
  if (typeof value === "string") return value;

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "";
  }
};

const parseJsonLd = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return JSON.parse(trimmed);
};

const describeTarget = (
  targetType: SeoTargetType | "",
  targetId: string,
  products: ProductOption[],
  categories: BasicOption[],
  brands: BasicOption[],
) => {
  if (!targetType || !targetId) return "No target selected.";

  if (targetType === "product") {
    const product = products.find((item) => item.id === targetId);
    return product ? `${product.name} (${product.sku})` : targetId;
  }

  if (targetType === "category") {
    const category = categories.find((item) => item.id === targetId);
    return category ? category.name : targetId;
  }

  const brand = brands.find((item) => item.id === targetId);
  return brand ? brand.name : targetId;
};

export default function SeoPage() {
  const [items, setItems] = useState<SeoItem[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 10, totalPage: 1 });
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [categories, setCategories] = useState<BasicOption[]>([]);
  const [brands, setBrands] = useState<BasicOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<SeoItem | null>(null);
  const [viewing, setViewing] = useState<SeoItem | null>(null);
  const [form, setForm] = useState<SeoForm>(emptyForm);
  const [attachSeoId, setAttachSeoId] = useState("");
  const [attachTargetType, setAttachTargetType] = useState<SeoTargetType>("product");
  const [attachTargetId, setAttachTargetId] = useState("");
  const [lookupTargetSeo, setLookupTargetSeo] = useState<SeoItem | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const loadCatalog = async () => {
    const [productResponse, categoryResponse, brandResponse] = await Promise.all([
      Axios.get("/products?limit=100", { withCredentials: true }),
      Axios.get("/categories?limit=100", { withCredentials: true }),
      Axios.get("/brands?limit=100", { withCredentials: true }),
    ]);

    setProducts(unwrapItems(productResponse.data) as ProductOption[]);
    setCategories(unwrapItems(categoryResponse.data) as BasicOption[]);
    setBrands(unwrapItems(brandResponse.data) as BasicOption[]);
  };

  const loadSeo = async (nextPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(nextPage));
      params.set("limit", "10");
      if (search.trim()) params.set("search", search.trim());

      const response = await Axios.get<ApiResponse<SeoListResponse>>(`/seo?${params.toString()}`, {
        withCredentials: true,
      });
      const payload = "data" in response.data ? response.data.data : response.data;

      setItems((payload?.items ?? []) as SeoItem[]);
      setMeta((payload?.meta ?? meta) as Meta);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        await Promise.all([loadCatalog(), loadSeo(1)]);
      } catch (error) {
        toast.error(errorMessage(error));
      } finally {
        setLoading(false);
      }
    };

    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const run = async () => {
      if (!loading) {
        await loadSeo(page);
      }
    };

    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const totalPages = meta.totalPage || 1;
  const filledTitles = useMemo(
    () => items.filter((item) => Boolean(item.metaTitle?.trim())).length,
    [items],
  );
  const filledDescriptions = useMemo(
    () => items.filter((item) => Boolean(item.metaDescription?.trim())).length,
    [items],
  );
  const filledCanonical = useMemo(
    () => items.filter((item) => Boolean(item.canonical?.trim())).length,
    [items],
  );
  const filledJsonLd = useMemo(
    () => items.filter((item) => item.jsonLd && String(item.jsonLd).trim() !== "").length,
    [items],
  );

  const targetOptions = useMemo(() => {
    if (attachTargetType === "product") {
      return products.map((item) => ({
        id: item.id,
        label: `${item.name} (${item.sku})`,
      }));
    }

    if (attachTargetType === "category") {
      return categories.map((item) => ({ id: item.id, label: item.name }));
    }

    return brands.map((item) => ({ id: item.id, label: item.name }));
  }, [attachTargetType, brands, categories, products]);

  const targetDescription = useMemo(
    () => describeTarget(attachTargetType, attachTargetId, products, categories, brands),
    [attachTargetId, attachTargetType, brands, categories, products],
  );

  const openEditor = (item?: SeoItem) => {
    setEditing(item || null);
    setForm(
      item
        ? {
            metaTitle: item.metaTitle || "",
            metaDescription: item.metaDescription || "",
            keywords: item.keywords || "",
            canonical: item.canonical || "",
            ogImage: item.ogImage || "",
            robots: item.robots || "",
            jsonLd: stringifyJsonLd(item.jsonLd),
            targetType: "",
            targetId: "",
          }
        : emptyForm,
    );
    setViewing(null);
  };

  const closeEditor = () => {
    setEditing(null);
  };

  const saveSeo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    let jsonLdValue: unknown;
    try {
      jsonLdValue = parseJsonLd(form.jsonLd);
    } catch {
      toast.error("Invalid JSON-LD payload.");
      return;
    }

    if (form.targetType && !form.targetId.trim()) {
      toast.error("Target ID is required when a target type is selected.");
      return;
    }

    if (form.targetId.trim() && !form.targetType) {
      toast.error("Target type is required when a target ID is selected.");
      return;
    }

    const payload = {
      ...(form.metaTitle.trim() ? { metaTitle: form.metaTitle.trim() } : {}),
      ...(form.metaDescription.trim() ? { metaDescription: form.metaDescription.trim() } : {}),
      ...(form.keywords.trim() ? { keywords: form.keywords.trim() } : {}),
      ...(form.canonical.trim() ? { canonical: form.canonical.trim() } : {}),
      ...(form.ogImage.trim() ? { ogImage: form.ogImage.trim() } : {}),
      ...(form.robots.trim() ? { robots: form.robots.trim() } : {}),
      ...(typeof jsonLdValue !== "undefined" ? { jsonLd: jsonLdValue } : {}),
      ...(form.targetType && form.targetId.trim()
        ? { targetType: form.targetType, targetId: form.targetId.trim() }
        : {}),
    };

    setSaving(true);
    try {
      if (editing) {
        await Axios.patch(`/seo/${editing.id}`, payload, { withCredentials: true });
        toast.success("SEO record updated.");
      } else {
        await Axios.post("/seo", payload, { withCredentials: true });
        toast.success("SEO record created.");
      }
      closeEditor();
      await loadSeo(editing ? page : 1);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const deleteSeo = async (item: SeoItem) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Delete this SEO record?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
    });

    if (!result.isConfirmed) return;

    try {
      await Axios.delete(`/seo/${item.id}`, { withCredentials: true });
      toast.success("SEO record deleted.");
      setViewing(null);
      await loadSeo(page);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    setPage(1);
    await loadSeo(1);
  };

  const loadTargetSeo = async () => {
    if (!attachTargetId.trim()) {
      toast.error("Select a target first.");
      return;
    }

    setLookupLoading(true);
    try {
      const response = await Axios.get(
        `/seo/target/${attachTargetType}/${attachTargetId.trim()}`,
        { withCredentials: true },
      );
      const payload = response.data?.data ?? response.data;
      setLookupTargetSeo(payload as SeoItem);
      toast.success("Loaded SEO for the selected target.");
    } catch (error) {
      setLookupTargetSeo(null);
      toast.error(errorMessage(error));
    } finally {
      setLookupLoading(false);
    }
  };

  const attachSeo = async () => {
    if (!attachSeoId) {
      toast.error("Select an SEO record first.");
      return;
    }
    if (!attachTargetId.trim()) {
      toast.error("Select a target first.");
      return;
    }

    try {
      await Axios.patch(
        `/seo/${attachSeoId}/attach`,
        {
          targetType: attachTargetType,
          targetId: attachTargetId.trim(),
        },
        { withCredentials: true },
      );
      toast.success("SEO attached to target.");
      await loadSeo(page);
      await loadTargetSeo();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const unlinkSeo = async () => {
    if (!attachTargetId.trim()) {
      toast.error("Select a target first.");
      return;
    }

    try {
      await Axios.patch(
        `/seo/target/${attachTargetType}/${attachTargetId.trim()}/unlink`,
        {},
        { withCredentials: true },
      );
      toast.success("SEO unlinked from target.");
      setLookupTargetSeo(null);
      await loadSeo(page);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const openAttachment = (item: SeoItem) => {
    setAttachSeoId(item.id);
  };

  return (
    <section className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Content & CMS</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-secondary">SEO</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage metadata, canonical URLs, JSON-LD, and page-level target attachments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => void refresh()} className="gap-2">
            <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} />
            Refresh
          </Button>
          <Button onClick={() => openEditor()} className="gap-2">
            <Plus className="size-4" />
            New SEO
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total records" value={meta.total} />
        <Stat label="With title" value={filledTitles} accent />
        <Stat label="With canonical" value={filledCanonical} />
        <Stat label="With JSON-LD" value={filledJsonLd} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,1fr)]">
        <Card className="border-0 shadow-lg">
          <CardContent className="p-0">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-h-10 flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search meta title, description, keywords, or canonical..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <Button variant="outline" onClick={() => void refresh()} className="gap-2">
                <Search className="size-4" />
                Search
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                  <tr>
                    {["Meta title", "Canonical", "Robots", "Updated", "Actions"].map((heading) => (
                      <th key={heading} className="px-4 py-3 font-medium">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loading && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center">
                        <Loader2 className="mx-auto animate-spin text-muted-foreground" />
                      </td>
                    </tr>
                  )}
                  {!loading && items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-muted-foreground">
                        No SEO records found.
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    items.map((item) => (
                      <tr key={item.id} className="hover:bg-primary/[.03]">
                        <td className="px-4 py-3">
                          <p className="max-w-[280px] truncate font-semibold text-secondary">
                            {item.metaTitle || "Untitled SEO"}
                          </p>
                          <p className="max-w-[280px] truncate text-xs text-muted-foreground">
                            {item.metaDescription || "No description provided."}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <p className="max-w-[260px] truncate">{item.canonical || "—"}</p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <p className="max-w-[160px] truncate">{item.robots || "—"}</p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDate(item.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setViewing(item)}
                              aria-label="View SEO record"
                            >
                              <Eye />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditor(item)}
                              aria-label="Edit SEO record"
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openAttachment(item)}
                              className="gap-1 text-primary"
                            >
                              <Link2 className="size-4" />
                              Attach
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => void deleteSeo(item)}
                              aria-label="Delete SEO record"
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={meta.page}
              totalPages={totalPages}
              total={meta.total}
              disabled={loading}
              onPageChange={setPage}
            />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-lg text-secondary">
              <ArrowRight className="size-5 text-primary" />
              {editing ? "Edit SEO record" : "Create SEO record"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-6">
            <form onSubmit={saveSeo} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-secondary">Meta title</span>
                <Input
                  value={form.metaTitle}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, metaTitle: event.target.value }))
                  }
                  placeholder="Product title for search engines"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-secondary">Meta description</span>
                <textarea
                  rows={4}
                  value={form.metaDescription}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, metaDescription: event.target.value }))
                  }
                  placeholder="Search snippet description"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:border-primary"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">Keywords</span>
                  <Input
                    value={form.keywords}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, keywords: event.target.value }))
                    }
                    placeholder="gift box, birthday, custom"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">Robots</span>
                  <Input
                    value={form.robots}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, robots: event.target.value }))
                    }
                    placeholder="index,follow"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">Canonical URL</span>
                  <Input
                    value={form.canonical}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, canonical: event.target.value }))
                    }
                    placeholder="https://example.com/product"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">OG image URL</span>
                  <Input
                    value={form.ogImage}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, ogImage: event.target.value }))
                    }
                    placeholder="https://example.com/og-image.jpg"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">Target type</span>
                  <BrandSelect
                    value={form.targetType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        targetType: event.target.value as SeoTargetType | "",
                        targetId: "",
                      }))
                    }
                    className="h-10 w-full rounded-lg border bg-white px-3 text-sm"
                  >
                    <option value="">No target</option>
                    <option value="product">Product</option>
                    <option value="category">Category</option>
                    <option value="brand">Brand</option>
                  </BrandSelect>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">Target item</span>
                  <BrandSelect
                    value={form.targetId}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, targetId: event.target.value }))
                    }
                    className="h-10 w-full rounded-lg border bg-white px-3 text-sm"
                    disabled={!form.targetType}
                  >
                    <option value="">Select target</option>
                    {form.targetType === "product" &&
                      products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} ({product.sku})
                        </option>
                      ))}
                    {form.targetType === "category" &&
                      categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    {form.targetType === "brand" &&
                      brands.map((brand) => (
                        <option key={brand.id} value={brand.id}>
                          {brand.name}
                        </option>
                      ))}
                  </BrandSelect>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-secondary">JSON-LD</span>
                <textarea
                  rows={6}
                  value={form.jsonLd}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, jsonLd: event.target.value }))
                  }
                  placeholder='{"@context":"https://schema.org"}'
                  className="w-full rounded-lg border px-3 py-2 font-mono text-sm outline-none transition focus:border-primary"
                />
              </label>

              <p className="rounded-lg bg-primary/5 px-3 py-2 text-xs text-primary">
                Target preview: {targetDescription}
              </p>

              <div className="flex justify-end gap-2 border-t pt-4">
                {editing && (
                  <Button type="button" variant="outline" onClick={closeEditor}>
                    Cancel
                  </Button>
                )}
                <Button type="submit" disabled={saving} className="gap-2">
                  {saving && <Loader2 className="size-4 animate-spin" />}
                  {editing ? "Save SEO" : "Create SEO"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-lg text-secondary">
            <Link2 className="size-5 text-primary" />
            Target management
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-secondary">Target type</span>
                <BrandSelect
                  value={attachTargetType}
                  onChange={(event) => {
                    setAttachTargetType(event.target.value as SeoTargetType);
                    setAttachTargetId("");
                    setLookupTargetSeo(null);
                  }}
                  className="h-10 w-full rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="product">Product</option>
                  <option value="category">Category</option>
                  <option value="brand">Brand</option>
                </BrandSelect>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-secondary">Target item</span>
                <BrandSelect
                  value={attachTargetId}
                  onChange={(event) => setAttachTargetId(event.target.value)}
                  className="h-10 w-full rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="">Select target</option>
                  {targetOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </BrandSelect>
              </label>
            </div>

            <div className="rounded-xl border bg-muted/20 p-4 text-sm text-muted-foreground">
              Current target: <span className="font-medium text-secondary">{targetDescription}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void loadTargetSeo()} disabled={lookupLoading}>
                {lookupLoading && <Loader2 className="size-4 animate-spin" />}
                Load current SEO
              </Button>
              <Button variant="outline" onClick={() => void unlinkSeo()} className="gap-2">
                <Unlink2 className="size-4" />
                Unlink target
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-primary">Attach existing SEO</p>
                <p className="text-xs text-muted-foreground">
                  Select a record from the list or load one into the editor first.
                </p>
              </div>
              <div className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                Selected: {attachSeoId || "None"}
              </div>
            </div>

            <div className="rounded-xl border bg-white p-4">
              <div className="mb-4 flex items-center gap-2">
                <BrandSelect
                  value={attachSeoId}
                  onChange={(event) => setAttachSeoId(event.target.value)}
                  className="h-10 flex-1 rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="">Select SEO record</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.metaTitle || item.id}
                    </option>
                  ))}
                </BrandSelect>
                <Button variant="outline" onClick={() => setAttachSeoId(items[0]?.id || "")}>
                  First item
                </Button>
              </div>

              <div className="space-y-3">
                {lookupTargetSeo ? (
                  <div className="rounded-lg bg-primary/5 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      Target SEO
                    </p>
                    <p className="mt-1 font-semibold text-secondary">
                      {lookupTargetSeo.metaTitle || "Untitled SEO"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {lookupTargetSeo.metaDescription || "No description provided."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => openEditor(lookupTargetSeo)}>
                        Edit loaded SEO
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setAttachSeoId(lookupTargetSeo.id)}
                      >
                        Use as attach record
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Load a target to see its current SEO record.
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => openEditor()}>
                  New SEO record
                </Button>
                <Button onClick={() => void attachSeo()} className="gap-2">
                  <Link2 className="size-4" />
                  Attach SEO
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {viewing && (
        <SeoModal
          item={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => openEditor(viewing)}
          onDelete={() => void deleteSeo(viewing)}
          onAttach={() => setAttachSeoId(viewing.id)}
        />
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`mt-2 text-2xl font-semibold ${accent ? "text-primary" : "text-secondary"}`}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

function SeoModal({
  item,
  onClose,
  onEdit,
  onDelete,
  onAttach,
}: {
  item: SeoItem;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAttach: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-primary">SEO details</p>
            <h2 className="mt-1 text-2xl font-semibold text-secondary">
              {item.metaTitle || "Untitled SEO"}
            </h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Detail label="Canonical" value={item.canonical || "Not set"} />
          <Detail label="Robots" value={item.robots || "Not set"} />
          <Detail label="Keywords" value={item.keywords || "Not set"} />
          <Detail label="OG image" value={item.ogImage || "Not set"} />
        </div>

        <div className="mt-5">
          <p className="text-xs text-muted-foreground">Description</p>
          <p className="mt-1 rounded-xl border bg-muted/20 p-3 text-sm leading-6 text-secondary">
            {item.metaDescription || "No description provided."}
          </p>
        </div>

        <div className="mt-5">
          <p className="text-xs text-muted-foreground">JSON-LD</p>
          <pre className="mt-1 overflow-x-auto rounded-xl border bg-slate-950 p-3 text-xs leading-6 text-slate-100">
            {stringifyJsonLd(item.jsonLd) || "No JSON-LD configured."}
          </pre>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
          <Button variant="outline" onClick={onAttach}>
            Use for attach
          </Button>
          <Button variant="outline" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="destructive" onClick={onDelete}>
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-muted/20 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium text-secondary">{value}</p>
    </div>
  );
}
