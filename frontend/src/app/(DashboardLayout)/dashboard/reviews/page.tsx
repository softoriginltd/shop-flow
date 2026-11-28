"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useEffect, useMemo, useState } from "react";
import type { Dispatch, FormEvent, SetStateAction } from "react";
import type { AxiosError } from "axios";
import {
  Eye,
  ImagePlus,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import Image from "next/image";

import Axios from "@/hooks/useAxios";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/common/Pagination";

type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  sku: string;
};

type ReviewImageItem = {
  id: string;
  url: string;
  altText: string | null;
};

type ReviewItem = {
  id: string;
  productId: string;
  customerName: string;
  email: string | null;
  rating: number;
  comment: string | null;
  status: boolean;
  createdAt: string;
  updatedAt: string;
  images?: ReviewImageItem[];
  likeCount: number;
  likedByMe: boolean;
  product: ProductSummary;
};

type Meta = {
  total: number;
  page: number;
  limit: number;
  totalPage: number;
};

type ReviewListResponse = {
  items: ReviewItem[];
  meta: Meta;
};

type ApiResponse<T> = T | { data: T };

type ReviewStats = {
  productId: string;
  averageRating: number;
  totalReviews: number;
};

type ReviewForm = {
  productId: string;
  customerName: string;
  email: string;
  rating: string;
  comment: string;
  status: boolean;
};

type ProductOption = {
  id: string;
  name: string;
  slug?: string;
  sku?: string;
};

const emptyForm: ReviewForm = {
  productId: "",
  customerName: "",
  email: "",
  rating: "5",
  comment: "",
  status: false,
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

const renderStars = (rating: number) =>
  Array.from({ length: 5 }, (_, index) => (
    <Star
      key={index}
      className={index < rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-slate-300"}
    />
  ));

export default function ReviewsPage() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 10, totalPage: 1 });
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "true" | "false">("ALL");
  const [ratingFilter, setRatingFilter] = useState("");
  const [editing, setEditing] = useState<ReviewItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [viewing, setViewing] = useState<ReviewItem | null>(null);
  const [form, setForm] = useState<ReviewForm>(emptyForm);
  const [reviewImages, setReviewImages] = useState<File[]>([]);
  const [keptImageIds, setKeptImageIds] = useState<string[]>([]);

  const loadProducts = async () => {
    const response = await Axios.get("/products?limit=100", { withCredentials: true });
    setProducts(unwrapItems(response.data) as ProductOption[]);
  };

  const loadReviews = async (nextPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(nextPage));
      params.set("limit", "10");
      if (search.trim()) params.set("search", search.trim());
      if (productFilter) params.set("productId", productFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (ratingFilter) params.set("rating", ratingFilter);

      const response = await Axios.get<ApiResponse<ReviewListResponse>>(`/reviews?${params.toString()}`, {
        withCredentials: true,
      });
      const payload = "data" in response.data ? response.data.data : response.data;
      const nextItems = (payload?.items ?? []) as ReviewItem[];
      const nextMeta = (payload?.meta ?? meta) as Meta;

      setItems(nextItems);
      setMeta(nextMeta);

      if (productFilter) {
        try {
          const statsResponse = await Axios.get(`/reviews/product/${productFilter}/stats`, {
            withCredentials: true,
          });
          const statsPayload = statsResponse.data?.data ?? statsResponse.data;
          setStats(statsPayload as ReviewStats);
        } catch {
          setStats(null);
        }
      } else {
        setStats(null);
      }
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
        await Promise.all([loadProducts(), loadReviews(1)]);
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
        await loadReviews(page);
      }
    };

    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const totalPages = meta.totalPage || 1;
  const visibleReviewed = useMemo(() => items.filter((item) => item.status).length, [items]);
  const visiblePending = useMemo(() => items.filter((item) => !item.status).length, [items]);
  const visibleAverage = useMemo(() => {
    if (!items.length) return 0;
    return Number((items.reduce((sum, item) => sum + item.rating, 0) / items.length).toFixed(1));
  }, [items]);

  const selectedStatsLabel = useMemo(() => {
    if (!productFilter || !stats) return "Select a product to see aggregate stats.";
    const product = products.find((item) => item.id === productFilter);
    return `${product?.name || "Selected product"} has ${stats.totalReviews} reviews with a ${stats.averageRating.toFixed(1)} average rating.`;
  }, [productFilter, products, stats]);

  const openEditor = (review?: ReviewItem) => {
    setEditing(review || null);
    setReviewImages([]);
    setKeptImageIds(review?.images?.map((image) => image.id) || []);
    setForm(
      review
        ? {
            productId: review.productId,
            customerName: review.customerName,
            email: review.email || "",
            rating: String(review.rating),
            comment: review.comment || "",
            status: review.status,
          }
        : emptyForm,
    );
    setViewing(null);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditing(null);
    setReviewImages([]);
    setKeptImageIds([]);
  };

  const saveReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.productId.trim()) {
      toast.error("Product is required.");
      return;
    }
    if (!form.customerName.trim()) {
      toast.error("Customer name is required.");
      return;
    }

    const rating = Number(form.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      toast.error("Rating must be between 1 and 5.");
      return;
    }

    const payload = new FormData();
    payload.append("productId", form.productId.trim());
    payload.append("customerName", form.customerName.trim());
    payload.append("rating", String(rating));
    payload.append("status", String(form.status));
    if (form.email.trim()) payload.append("email", form.email.trim());
    if (form.comment.trim()) payload.append("comment", form.comment.trim());
    if (editing) payload.append("keepImageIds", JSON.stringify(keptImageIds));
    reviewImages.forEach((image) => payload.append("images", image));

    setSaving(true);
    try {
      if (editing) {
        await Axios.patch(`/reviews/${editing.id}`, payload, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Review updated.");
      } else {
        await Axios.post("/reviews", payload, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success("Review created.");
      }
      closeEditor();
      await loadReviews(editing ? page : 1);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const removeReview = async (review: ReviewItem) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `Delete review from ${review.customerName}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
    });

    if (!result.isConfirmed) return;

    try {
      await Axios.delete(`/reviews/${review.id}`, { withCredentials: true });
      toast.success("Review deleted.");
      setViewing(null);
      await loadReviews(page);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const toggleStatus = async (review: ReviewItem) => {
    try {
      await Axios.patch(
        `/reviews/${review.id}/status`,
        { status: !review.status },
        { withCredentials: true },
      );
      toast.success(review.status ? "Review marked pending." : "Review approved.");
      await loadReviews(page);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const applyFilters = async () => {
    setRefreshing(true);
    setPage(1);
    await loadReviews(1);
  };

  return (
    <section className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Customer Engagement</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-secondary">
            Reviews
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Moderate product feedback, manage publication status, and keep customer ratings in sync.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => void applyFilters()} className="gap-2">
            <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} />
            Refresh
          </Button>
          <Button onClick={() => openEditor()} className="gap-2">
            <Plus className="size-4" />
            New review
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total visible" value={meta.total} />
        <Stat label="Approved on page" value={visibleReviewed} accent />
        <Stat label="Pending on page" value={visiblePending} />
        <Stat label="Average rating" value={visibleAverage.toFixed(1)} />
      </div>

      {stats && (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                Product stats
              </p>
              <p className="mt-1 text-sm text-secondary">{selectedStatsLabel}</p>
            </div>
            <div className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Product ID: {stats.productId}
            </div>
          </CardContent>
        </Card>
      )}

      <div>
        <Card className="border-0 shadow-lg">
          <CardContent className="p-0">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-h-10 flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer, email, or comment..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <BrandSelect
                  value={productFilter}
                  onChange={(event) => setProductFilter(event.target.value)}
                  className="h-10 rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="">All products</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} {product.sku ? `(${product.sku})` : ""}
                    </option>
                  ))}
                </BrandSelect>
                <BrandSelect
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as "ALL" | "true" | "false")
                  }
                  className="h-10 rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="ALL">All statuses</option>
                  <option value="true">Approved</option>
                  <option value="false">Pending</option>
                </BrandSelect>
                <BrandSelect
                  value={ratingFilter}
                  onChange={(event) => setRatingFilter(event.target.value)}
                  className="h-10 rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="">All ratings</option>
                  <option value="5">5 stars</option>
                  <option value="4">4 stars</option>
                  <option value="3">3 stars</option>
                  <option value="2">2 stars</option>
                  <option value="1">1 star</option>
                </BrandSelect>
                <Button variant="outline" onClick={() => void applyFilters()} className="gap-2">
                  <Search className="size-4" />
                  Filter
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                  <tr>
                    {["Customer", "Product", "Rating", "Media", "Status", "Updated", "Actions"].map(
                      (heading) => (
                        <th key={heading} className="px-4 py-3 font-medium">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loading && (
                    <tr>
                      <td colSpan={7} className="p-12 text-center">
                        <Loader2 className="mx-auto animate-spin text-muted-foreground" />
                      </td>
                    </tr>
                  )}
                  {!loading && items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-muted-foreground">
                        No reviews found.
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    items.map((review) => (
                      <tr key={review.id} className="hover:bg-primary/[.03]">
                        <td className="px-4 py-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-secondary">{review.customerName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {review.email || "No email provided"}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-secondary">
                              {review.product.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {review.product.sku}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">{renderStars(review.rating)}</div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {review.rating.toFixed(1)} / 5
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs text-muted-foreground">
                            <p>{review.images?.length || 0} photos</p>
                            <p>{review.likeCount || 0} likes</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              review.status
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {review.status ? "Approved" : "Pending"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDate(review.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setViewing(review)}
                              aria-label="View review"
                            >
                              <Eye />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditor(review)}
                              aria-label="Edit review"
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void toggleStatus(review)}
                              className="text-primary"
                            >
                              {review.status ? "Pend" : "Approve"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => void removeReview(review)}
                              aria-label="Delete review"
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
      </div>

      {editorOpen && (
        <ReviewEditorModal
          editing={editing}
          form={form}
          products={products}
          saving={saving}
          onClose={closeEditor}
          onSubmit={saveReview}
          onChange={setForm}
          reviewImages={reviewImages}
          onReviewImagesChange={setReviewImages}
          keptImageIds={keptImageIds}
          onKeptImageIdsChange={setKeptImageIds}
        />
      )}

      {viewing && (
        <ReviewModal
          item={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => openEditor(viewing)}
          onToggle={() => void toggleStatus(viewing)}
          onDelete={() => void removeReview(viewing)}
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

function ReviewEditorModal({
  editing,
  form,
  products,
  saving,
  onClose,
  onSubmit,
  onChange,
  reviewImages,
  onReviewImagesChange,
  keptImageIds,
  onKeptImageIdsChange,
}: {
  editing: ReviewItem | null;
  form: ReviewForm;
  products: ProductOption[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChange: Dispatch<SetStateAction<ReviewForm>>;
  reviewImages: File[];
  onReviewImagesChange: Dispatch<SetStateAction<File[]>>;
  keptImageIds: string[];
  onKeptImageIdsChange: Dispatch<SetStateAction<string[]>>;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b px-6 py-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-secondary">
            <MessageSquareQuote className="size-5 text-primary" />
            {editing ? "Edit review" : "Create review"}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} disabled={saving} aria-label="Close">
            <X />
          </Button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-6">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-secondary">Product</span>
            <BrandSelect
              value={form.productId}
              onChange={(event) => onChange((current) => ({ ...current, productId: event.target.value }))}
              className="h-11 w-full rounded-lg border bg-white px-3 text-sm"
            >
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </BrandSelect>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-secondary">Customer name</span>
              <Input
                value={form.customerName}
                onChange={(event) => onChange((current) => ({ ...current, customerName: event.target.value }))}
                placeholder="e.g. Ayesha Rahman"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-secondary">Email</span>
              <Input
                value={form.email}
                onChange={(event) => onChange((current) => ({ ...current, email: event.target.value }))}
                placeholder="customer@example.com"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-secondary">Rating</span>
              <BrandSelect
                value={form.rating}
                onChange={(event) => onChange((current) => ({ ...current, rating: event.target.value }))}
                className="h-11 w-full rounded-lg border bg-white px-3 text-sm"
              >
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </BrandSelect>
            </label>
            <label className="flex items-center gap-3 rounded-xl border bg-muted/20 p-3 sm:mt-6">
              <input
                type="checkbox"
                checked={form.status}
                onChange={(event) => onChange((current) => ({ ...current, status: event.target.checked }))}
                className="size-4"
              />
              <span className="text-sm text-secondary">Publish immediately</span>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-secondary">Comment</span>
            <textarea
              rows={6}
              value={form.comment}
              onChange={(event) => onChange((current) => ({ ...current, comment: event.target.value }))}
              placeholder="Write the customer feedback here..."
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:border-primary"
            />
          </label>

          <div className="space-y-2">
            <div>
              <p className="text-sm font-medium text-secondary">Review photos</p>
              <p className="text-xs text-muted-foreground">
                Add up to 5 images. JPG, PNG, WEBP, AVIF, or GIF.
              </p>
            </div>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/40 bg-primary/[0.03] px-4 py-5 text-center transition hover:bg-primary/[0.06]">
              <ImagePlus className="mb-2 size-5 text-primary" />
              <span className="text-sm font-medium text-secondary">
                Choose review images
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="sr-only"
                onChange={(event) => {
                  const selected = Array.from(event.currentTarget.files || []);
                  const remainingSlots =
                    5 - keptImageIds.length - reviewImages.length;
                  if (selected.length > remainingSlots) {
                    toast.error(`You can add up to ${remainingSlots} more image(s).`);
                  }
                  if (remainingSlots > 0) {
                    onReviewImagesChange((current) => [
                      ...current,
                      ...selected.slice(0, remainingSlots),
                    ]);
                  }
                  event.currentTarget.value = "";
                }}
                disabled={
                  saving ||
                  keptImageIds.length + reviewImages.length >= 5
                }
              />
            </label>

            {(editing?.images?.some((image) =>
              keptImageIds.includes(image.id),
            ) ||
              reviewImages.length > 0) && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {editing?.images
                  ?.filter((image) => keptImageIds.includes(image.id))
                  .map((image) => (
                    <div key={image.id} className="relative">
                      <Image
                        src={image.url}
                        alt={image.altText || "Review image"}
                        width={120}
                        height={120}
                        unoptimized
                        className="aspect-square w-full rounded-lg border object-cover"
                      />
                      <button
                        type="button"
                        aria-label="Remove existing review image"
                        onClick={() =>
                          onKeptImageIdsChange((current) =>
                            current.filter((id) => id !== image.id),
                          )
                        }
                        className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-secondary shadow hover:text-primary"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                {reviewImages.map((file, index) => (
                  <ReviewImagePreview
                    key={`${file.name}-${file.lastModified}-${index}`}
                    file={file}
                    onRemove={() =>
                      onReviewImagesChange((current) =>
                        current.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="gap-2">
              {saving && <Loader2 className="size-4 animate-spin" />}
              {editing ? "Save review" : "Create review"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ReviewImagePreview({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.onerror = () => {
      toast.error(`Unable to preview ${file.name}.`);
    };
    reader.readAsDataURL(file);

    return () => reader.abort();
  }, [file]);

  return (
    <div className="relative">
      {previewUrl && (
        <img
          src={previewUrl}
          alt={file.name}
          className="aspect-square w-full rounded-lg border object-cover"
        />
      )}
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        onClick={onRemove}
        className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-secondary shadow hover:text-primary"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}

function ReviewModal({
  item,
  onClose,
  onEdit,
  onToggle,
  onDelete,
}: {
  item: ReviewItem;
  onClose: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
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
            <p className="text-sm text-primary">Review details</p>
            <h2 className="mt-1 text-2xl font-semibold text-secondary">{item.customerName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{item.product.name}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Detail label="Product" value={`${item.product.name} (${item.product.sku})`} />
          <Detail label="Email" value={item.email || "Not provided"} />
          <Detail label="Rating" value={`${item.rating.toFixed(1)} / 5`} />
          <Detail label="Status" value={item.status ? "Approved" : "Pending"} />
          <Detail label="Photos" value={String(item.images?.length || 0)} />
          <Detail label="Likes" value={String(item.likeCount || 0)} />
        </div>

        <div className="mt-5">
          <p className="text-xs text-muted-foreground">Comment</p>
          <p className="mt-1 rounded-xl border bg-muted/20 p-3 text-sm leading-6 text-secondary">
            {item.comment || "No comment provided."}
          </p>
        </div>

        {Boolean(item.images?.length) && (
          <div className="mt-5">
            <p className="text-xs text-muted-foreground">Review photos</p>
            <div className="mt-2 flex flex-wrap gap-3">
              {item.images?.map((image) => (
                <img
                  key={image.id}
                  src={image.url}
                  alt={image.altText || "Review image"}
                  className="size-24 rounded-lg border object-cover"
                />
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t pt-4">
          <Button variant="outline" onClick={onToggle}>
            {item.status ? "Mark pending" : "Approve"}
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
