"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Eye, ImagePlus, Loader2, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import type { AxiosError } from "axios";
import Axios from "@/hooks/useAxios";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type BrandStatus = "ACTIVE" | "DRAFT" | "HIDDEN";
type Brand = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  description: string | null;
  status: BrandStatus;
  createdAt: string;
  updatedAt: string;
};
type Form = { name: string; slug: string; logo: string; description: string; status: BrandStatus };

const empty: Form = { name: "", slug: "", logo: "", description: "", status: "ACTIVE" };
const data = (value: any) => value?.data?.items ?? value?.items ?? value?.data ?? [];
const errorMessage = (error: unknown) =>
  (error as AxiosError<{ message?: string }>)?.response?.data?.message || "Request failed";

function LogoPreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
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
        <p className="mt-0.5 text-[11px] text-muted-foreground">New logo selected</p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove selected logo"
        className="rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

export default function BrandsPage() {
  const [items, setItems] = useState<Brand[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [view, setView] = useState<Brand | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [file, setFile] = useState<File | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const response = await Axios.get("/brands?limit=100", { withCredentials: true });
      setItems(data(response.data) as Brand[]);
    } catch (error) {
      toast.error(errorMessage(error));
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
        (brand) =>
          (filter === "ALL" || brand.status === filter) &&
          `${brand.name} ${brand.slug} ${brand.description || ""}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [items, q, filter],
  );

  const open = (brand?: Brand) => {
    setEditing(brand || null);
    setForm(
      brand
        ? { name: brand.name, slug: brand.slug, logo: brand.logo || "", description: brand.description || "", status: brand.status }
        : empty,
    );
    setFile(null);
    setView(null);
    setFormOpen(true);
  };
  const set = (key: keyof Form, value: string) => setForm((current) => ({ ...current, [key]: value } as Form));

  const uploadFile = async (selected: File) => {
    const body = new FormData();
    body.append("file", selected);
    const response = await Axios.post("/media/upload", body, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });
    return (response.data?.data ?? response.data) as { id: string; url: string };
  };
  const deleteMediaForUrl = async (url: string) => {
    if (!url) return;
    try {
      const response = await Axios.get(`/media?search=${encodeURIComponent(url)}`, { withCredentials: true });
      const media = (data(response.data) as Array<{ id: string; url: string }>).find((item) => item.url === url);
      if (media) await Axios.delete(`/media/${media.id}`, { withCredentials: true });
    } catch {
      /* The brand operation has already completed. */
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    let uploaded: { id: string; url: string } | null = null;
    try {
      if (file) uploaded = await uploadFile(file);
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        logo: uploaded?.url || form.logo || undefined,
        description: form.description || undefined,
        status: form.status,
      };
      if (editing) {
        await Axios.patch(`/brands/${editing.id}`, payload, { withCredentials: true });
        if (uploaded && editing.logo && editing.logo !== uploaded.url) await deleteMediaForUrl(editing.logo);
      } else await Axios.post("/brands", payload, { withCredentials: true });
      toast.success(editing ? "Brand updated" : "Brand created");
      setFormOpen(false);
      setFile(null);
      await load();
    } catch (error) {
      if (uploaded) await deleteMediaForUrl(uploaded.url);
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (brand: Brand) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `Delete “${brand.name}”?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
    });

    if (!result.isConfirmed) return;
    try {
      await Axios.delete(`/brands/${brand.id}`, { withCredentials: true });
      if (brand.logo) await deleteMediaForUrl(brand.logo);
      toast.success("Brand deleted");
      setView(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <section className="mx-auto max-w-[1600px] space-y-4 p-3 sm:p-4 lg:p-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Catalog management</p>
          <h1 className="mt-1 text-2xl font-semibold text-secondary">Brands</h1>
          <p className="mt-2 text-sm text-muted-foreground">Manage your store brands and their logos.</p>
        </div>
        <Button onClick={() => open()} className="cursor-pointer gap-2">
          <Plus className="size-4" />
          Add brand
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total brands" value={items.length} />
        <Stat label="Active on storefront" value={items.filter((x) => x.status === "ACTIVE").length} accent />
        <Stat label="Draft brands" value={items.filter((x) => x.status === "DRAFT").length} />
      </div>
      <Card className="border-0 shadow-lg">
        <CardContent className="p-0">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:justify-between">
            <div className="flex max-w-lg flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search brands..."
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
              <Button variant="outline" size="icon" onClick={() => void load()}>
                <RefreshCw className={loading ? "animate-spin" : ""} />
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                <tr>
                  {["Brand", "Slug", "Description", "Status", "Actions"].map((heading) => (
                    <th key={heading} className="px-4 py-2.5 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading && (
                  <tr>
                    <td colSpan={5} className="p-12 text-center">
                      <Loader2 className="mx-auto animate-spin" />
                    </td>
                  </tr>
                )}
                {!loading && shown.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-muted-foreground">
                      No brands found.
                    </td>
                  </tr>
                )}
                {!loading &&
                  shown.map((brand) => (
                    <tr key={brand.id} className="hover:bg-primary/[.03]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex size-11 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                            {brand.logo ? (
                              <Image
                                src={brand.logo}
                                alt={brand.name}
                                fill
                                sizes="64px"
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <ImagePlus className="size-5" />
                            )}
                          </div>
                          <p className="max-w-[220px] truncate font-semibold text-secondary">{brand.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">/{brand.slug}</td>
                      <td className="max-w-[260px] truncate px-4 py-3 text-muted-foreground">{brand.description || "—"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            brand.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-700"
                              : brand.status === "DRAFT"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {brand.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setView(brand)}>
                            <Eye />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => open(brand)}>
                            <Pencil />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => void remove(brand)}>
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
        <Modal
          close={() => {
            setFormOpen(false);
            setView(null);
          }}
        >
          {view ? (
            <>
              <Top title={view.name} sub="Brand details" close={() => setView(null)} />
              {view.logo && (
                <div className="relative mt-5 h-40 w-full overflow-hidden rounded-xl bg-muted/20">
                  <Image
                    src={view.logo}
                    alt={view.name}
                    fill
                    sizes="96px"
                    unoptimized
                    className="object-contain"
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
              </div>
              <p className="mt-5 text-sm text-muted-foreground">{view.description || "No description provided."}</p>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" onClick={() => open(view)}>
                  Edit
                </Button>
                <Button variant="destructive" onClick={() => void remove(view)}>
                  Delete
                </Button>
              </div>
            </>
          ) : (
            <>
              <Top title={editing ? "Edit brand" : "Add brand"} sub="Catalog setup" close={() => setFormOpen(false)} />
              <form onSubmit={save} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Name *">
                    <Input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Xiaomi" />
                  </Field>
                  <Field label="Slug">
                    <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="e.g. xiaomi" />
                  </Field>
                </div>
                <Field label="Brand logo">
                  <input
                    id="brand-logo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    className="sr-only"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  <label
                    htmlFor="brand-logo-upload"
                    className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-primary/35 bg-primary/[0.03] p-4 hover:border-primary/60"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ImagePlus className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-secondary">Upload brand logo</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Choose one JPG, PNG, WEBP or AVIF image
                      </span>
                    </span>
                    <span className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white">Browse</span>
                  </label>
                  {file ? (
                    <LogoPreview file={file} onRemove={() => setFile(null)} />
                  ) : form.logo ? (
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-border p-2.5">
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted/20">
                        <Image
                          src={form.logo}
                          alt={form.name || "Current brand"}
                          fill
                          sizes="80px"
                          unoptimized
                          className="object-contain"
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">Current logo will be kept unless replaced.</span>
                    </div>
                  ) : null}
                </Field>
                <Field label="Status">
                  <BrandSelect
                    value={form.status}
                    onChange={(e) => set("status", e.target.value)}
                    className="h-9 w-full rounded-lg border bg-white px-3 text-sm"
                  >
                    <option>ACTIVE</option>
                    <option>DRAFT</option>
                    <option>HIDDEN</option>
                  </BrandSelect>
                </Field>
                <Field label="Description">
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder="e.g. Xiaomi creates smart devices and accessories for everyday use."
                    className="w-full rounded-lg border p-2 text-sm"
                  />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                    Cancel
                  </Button>
                  <Button disabled={saving}>
                    {saving && <Loader2 className="animate-spin" />}
                    {editing ? "Save changes" : "Create brand"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`mt-2 text-2xl font-semibold ${accent ? "text-primary" : "text-secondary"}`}>{value}</p>
      </CardContent>
    </Card>
  );
}

function Top({ title, sub, close }: { title: string; sub: string; close: () => void }) {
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

function Modal({ children, close }: { children: React.ReactNode; close: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-secondary">{label}</span>
      {children}
    </label>
  );
}
