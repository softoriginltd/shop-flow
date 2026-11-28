"use client";

import BrandSelect from '@/components/ui/BrandSelect';
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Eye,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import type { AxiosError } from "axios";
import Axios from "@/hooks/useAxios";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  sortOrder: number;
  status: "ACTIVE" | "DRAFT" | "HIDDEN";
  parent?: { name: string } | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
};

type Form = {
  name: string;
  slug: string;
  description: string;
  image: string;
  parentId: string;
  sortOrder: string;
  status: Category["status"];
  metaTitle: string;
  metaDescription: string;
};

const empty: Form = {
  name: "",
  slug: "",
  description: "",
  image: "",
  parentId: "",
  sortOrder: "0",
  status: "ACTIVE",
  metaTitle: "",
  metaDescription: "",
};

const data = (x: any) => x?.data?.items ?? x?.items ?? x?.data ?? [];
const message = (e: unknown) =>
  (e as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Request failed";

function CategoryImagePreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setSrc(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 shadow-sm">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted/40">
        {src && (
          <Image
            src={src}
            alt={file.name}
            fill
            sizes="80px"
            unoptimized
            className="object-cover"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-secondary">{file.name}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">New image selected</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove selected image"
        className="rounded-lg p-2 text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

export default function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([]),
    [q, setQ] = useState(""),
    [filter, setFilter] = useState("ALL"),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [formOpen, setFormOpen] = useState(false),
    [editing, setEditing] = useState<Category | null>(null),
    [view, setView] = useState<Category | null>(null),
    [form, setForm] = useState(empty),
    [file, setFile] = useState<File | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await Axios.get("/categories", { withCredentials: true });
      setItems(data(r.data));
    } catch (e) {
      toast.error(message(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const shown = useMemo(
    () =>
      items.filter(
        (x) =>
          (filter === "ALL" || x.status === filter) &&
          `${x.name} ${x.slug} ${x.description || ""}`
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [items, q, filter],
  );

  const open = (x?: Category) => {
    setEditing(x || null);
    setForm(
      x
        ? {
            name: x.name,
            slug: x.slug,
            description: x.description || "",
            image: x.image || "",
            parentId: x.parentId || "",
            sortOrder: String(x.sortOrder),
            status: x.status,
            metaTitle: x.metaTitle || "",
            metaDescription: x.metaDescription || "",
          }
        : empty,
    );
    setFile(null);
    setFormOpen(true);
    setView(null);
  };

  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const uploadFile = async (f: File) => {
    const body = new FormData();
    body.append("file", f);
    const r = await Axios.post("/media/upload", body, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });
    return (r.data?.data ?? r.data) as { id: string; url: string };
  };

  const deleteMediaForUrl = async (url: string) => {
    if (!url) return;
    try {
      const r = await Axios.get(`/media?search=${encodeURIComponent(url)}`, {
        withCredentials: true,
      });
      const found = (data(r.data) as Array<{ id: string; url: string }>).find(
        (m) => m.url === url,
      );
      if (found)
        await Axios.delete(`/media/${found.id}`, { withCredentials: true });
    } catch {}
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    let uploaded: { id: string; url: string } | null = null;
    try {
      if (file) uploaded = await uploadFile(file);
      const p = {
        ...form,
        image: uploaded?.url || form.image || undefined,
        slug: form.slug || undefined,
        parentId: form.parentId || null,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (editing) {
        await Axios.patch(`/categories/${editing.id}`, p, {
          withCredentials: true,
        });
        if (uploaded && editing.image && editing.image !== uploaded.url)
          await deleteMediaForUrl(editing.image);
      } else await Axios.post("/categories", p, { withCredentials: true });
      toast.success(editing ? "Category updated" : "Category created");
      setFormOpen(false);
      setFile(null);
      await load();
    } catch (e) {
      if (uploaded) await deleteMediaForUrl(uploaded.url);
      toast.error(message(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (x: Category) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `Delete “${x.name}”?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
    });

    if (!result.isConfirmed) return;
    try {
      await Axios.delete(`/categories/${x.id}`, { withCredentials: true });
      if (x.image) await deleteMediaForUrl(x.image);
      toast.success("Category deleted");
      setView(null);
      await load();
    } catch (e) {
      toast.error(message(e));
    }
  };

  return (
    <section className="mx-auto max-w-[1600px] space-y-4 p-3 sm:p-4 lg:p-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Catalog management</p>
          <h1 className="mt-1 text-2xl font-semibold text-secondary">
            Categories
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage hierarchy, visibility, ordering and SEO details.
          </p>
        </div>
        <Button onClick={() => open()} className="cursor-pointer gap-2">
          <Plus className="size-4" />
          Add category
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total categories" value={items.length} />
        <Stat
          label="Active on storefront"
          value={items.filter((x) => x.status === "ACTIVE").length}
          accent
        />
        <Stat
          label="Nested categories"
          value={items.filter((x) => x.parentId).length}
        />
      </div>
      <Card className="border-0 shadow-lg">
        <CardContent className="p-0">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:justify-between">
            <div className="flex max-w-lg flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search categories..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
            <div className="flex gap-2">
              <BrandSelect
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="h-9 rounded-lg border bg-white px-3 text-sm"
              >
                <option>ALL</option>
                <option>ACTIVE</option>
                <option>DRAFT</option>
                <option>HIDDEN</option>
              </BrandSelect>
              <Button
                variant="outline"
                size="icon"
                onClick={() => void load()}
              >
                <RefreshCw className={loading ? "animate-spin" : ""} />
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                <tr>
                  {[
                    "Category",
                    "Slug",
                    "Parent",
                    "Order",
                    "Status",
                    "Actions",
                  ].map((x) => (
                    <th key={x} className="px-4 py-2.5 font-medium">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center">
                      <Loader2 className="mx-auto animate-spin" />
                    </td>
                  </tr>
                )}
                {!loading && shown.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-12 text-center text-muted-foreground"
                    >
                      No categories found.
                    </td>
                  </tr>
                )}
                {!loading &&
                  shown.map((x) => (
                    <tr key={x.id} className="hover:bg-primary/[.03]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex size-11 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                            {x.image ? (
                              <Image
                                src={x.image}
                                alt={x.name}
                                fill
                                sizes="64px"
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <ImagePlus className="size-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate whitespace-nowrap font-semibold text-secondary">
                              {x.name}
                            </p>
                            <p className="max-w-xs truncate text-xs text-muted-foreground">
                              {x.description || "No description"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        /{x.slug}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm">
                        {x.parent?.name || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm">
                        {x.sortOrder}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            x.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-700"
                              : x.status === "DRAFT"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {x.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setView(x)}
                          >
                            <Eye />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => open(x)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => void remove(x)}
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
        </CardContent>
      </Card>
      {(formOpen || view) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/40 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setFormOpen(false);
              setView(null);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            {view ? (
              <>
                <Top
                  title={view.name}
                  sub="Category details"
                  close={() => setView(null)}
                />
                {view.image && (
                  <div className="relative mt-5 h-40 w-full overflow-hidden rounded-xl bg-muted/20">
                    <Image
                      src={view.image}
                      alt={view.name}
                      fill
                      sizes="96px"
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <p>
                    <span className="text-muted-foreground">Slug</span>
                    <br />/{view.slug}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Status</span>
                    <br />
                    {view.status}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Parent</span>
                    <br />
                    {view.parent?.name || "None"}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Sort order</span>
                    <br />
                    {view.sortOrder}
                  </p>
                </div>
                <p className="mt-5 text-sm text-muted-foreground">
                  {view.description || "No description provided."}
                </p>
                <div className="mt-6 flex justify-end gap-2">
                  <Button variant="outline" onClick={() => open(view)}>
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => void remove(view)}
                  >
                    Delete
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Top
                  title={editing ? "Edit category" : "Add category"}
                  sub="Catalog setup"
                  close={() => setFormOpen(false)}
                />
                <form onSubmit={save} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Name *">
                      <Input
                        required
                        value={form.name}
                        onChange={(e) => set("name", e.target.value)}
                        placeholder="e.g. Wireless Microphones"
                      />
                    </Field>
                    <Field label="Slug">
                      <Input
                        value={form.slug}
                        onChange={(e) => set("slug", e.target.value)}
                        placeholder="e.g. wireless-microphones"
                      />
                    </Field>
                  </div>
                  <Field label="Category image">
                    <input
                      id="category-image-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      className="sr-only"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                    <label
                      htmlFor="category-image-upload"
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-primary/35 bg-primary/[0.03] p-4 transition hover:border-primary/60 hover:bg-primary/[0.06]"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <ImagePlus className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-secondary">
                          Upload category image
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Choose one JPG, PNG, WEBP or AVIF image · Maximum 5 MB
                        </span>
                      </span>
                      <span className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white shadow-sm">
                        Browse
                      </span>
                    </label>
                    {file ? (
                      <CategoryImagePreview
                        file={file}
                        onRemove={() => setFile(null)}
                      />
                    ) : form.image ? (
                      <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 shadow-sm">
                        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted/40">
                          <Image
                            src={form.image}
                            alt={form.name || "Current category"}
                            fill
                            sizes="80px"
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-secondary">
                            Current category image
                          </p>
                          <p className="max-w-[260px] truncate text-[11px] text-muted-foreground">
                            Image will be kept unless you upload a replacement.
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Parent category">
                      <BrandSelect
                        value={form.parentId}
                        onChange={(e) => set("parentId", e.target.value)}
                        className="h-8 w-full rounded-lg border bg-white px-2.5 text-sm"
                      >
                        <option value="">No parent</option>
                        {items
                          .filter((x) => x.id !== editing?.id)
                          .map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.name}
                            </option>
                          ))}
                      </BrandSelect>
                    </Field>
                    <Field label="Status">
                      <BrandSelect
                        value={form.status}
                        onChange={(e) =>
                          set("status", e.target.value as Category["status"])
                        }
                        className="h-8 w-full rounded-lg border bg-white px-2.5 text-sm"
                      >
                        <option>ACTIVE</option>
                        <option>DRAFT</option>
                        <option>HIDDEN</option>
                      </BrandSelect>
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Sort order">
                      <Input
                        type="number"
                        value={form.sortOrder}
                        onChange={(e) => set("sortOrder", e.target.value)}
                        placeholder="e.g. 1"
                      />
                    </Field>
                    <Field label="Meta title">
                      <Input
                        value={form.metaTitle}
                        onChange={(e) => set("metaTitle", e.target.value)}
                        placeholder="e.g. Wireless Microphones | Shop Flow"
                      />
                    </Field>
                  </div>
                  <Field label="Description">
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) => set("description", e.target.value)}
                      placeholder="e.g. Explore wireless microphones for clear recording and calls."
                      className="w-full rounded-lg border p-2 text-sm"
                    />
                  </Field>
                  <Field label="Meta description">
                    <textarea
                      rows={2}
                      value={form.metaDescription}
                      onChange={(e) => set("metaDescription", e.target.value)}
                      placeholder="e.g. Shop wireless microphones with clear sound and fast delivery."
                      className="w-full rounded-lg border p-2 text-sm"
                    />
                  </Field>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setFormOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button disabled={saving}>
                      {saving && <Loader2 className="animate-spin" />}
                      {editing ? "Save changes" : "Create category"}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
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
  value: number;
  accent?: boolean;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p
          className={`mt-2 text-2xl font-semibold ${
            accent ? "text-primary" : "text-secondary"
          }`}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

function Top({
  title,
  sub,
  close,
}: {
  title: string;
  sub: string;
  close: () => void;
}) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-primary">{sub}</p>
        <h2 className="mt-1 text-2xl font-semibold text-secondary">{title}</h2>
      </div>
      <Button variant="ghost" size="icon" onClick={close}>
        <X />
      </Button>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-secondary">{label}</span>
      {children}
    </label>
  );
}
