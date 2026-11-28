"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import type { AxiosError } from "axios";
import Swal from "sweetalert2";
import {
  Clipboard,
  File,
  FileImage,
  FileText,
  Film,
  ImagePlus,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";

import Axios from "@/hooks/useAxios";
import { useSiteSettings, type SiteSettings } from "@/hooks/useSiteSettings";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import Pagination from "@/components/common/Pagination";

type MediaType = "IMAGE" | "VIDEO" | "DOCUMENT";

type MediaItem = {
  id: string;
  url: string;
  publicId: string | null;
  type: MediaType;
  fileName: string | null;
  size: number | null;
  uploadedById: string | null;
  createdAt: string;
  uploadedBy: { id: string; name: string; email: string } | null;
};

type MediaMeta = {
  total: number;
  page: number;
  limit: number;
  totalPage: number;
};
type MediaResponse = { items: MediaItem[]; meta: MediaMeta };

const PAGE_SIZE = 20;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "video/mp4",
  "application/pdf",
];

const emptyMeta: MediaMeta = {
  total: 0,
  page: 1,
  limit: PAGE_SIZE,
  totalPage: 1,
};
const unwrap = (value: unknown): MediaResponse => {
  const root = value as {
    data?: { items?: MediaItem[]; meta?: MediaMeta } | MediaItem[];
  };
  const data = root?.data;
  if (Array.isArray(data)) return { items: data, meta: emptyMeta };
  return {
    items: data?.items ?? [],
    meta: data?.meta ?? emptyMeta,
  };
};
const errorMessage = (error: unknown) =>
  (error as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Unable to complete the request.";

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [meta, setMeta] = useState<MediaMeta>(emptyMeta);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"ALL" | MediaType>("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editItem, setEditItem] = useState<MediaItem | null>(null);
  const [viewItem, setViewItem] = useState<MediaItem | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const settings = useSiteSettings();
  const hasSettingsSummary = Boolean(
    settings.siteName ||
    settings.logo ||
    settings.whatsappNumber ||
    settings.phone ||
    settings.email ||
    settings.address ||
    settings.businessHours ||
    settings.footerText ||
    settings.googleMapEmbed ||
    settings.messengerLink ||
    settings.facebookUrl ||
    settings.instagramUrl ||
    settings.tiktokUrl ||
    settings.youtubeUrl ||
    settings.gaId ||
    settings.gscId ||
    settings.fbPixelId,
  );

  const load = async (requestedPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(requestedPage),
        limit: String(PAGE_SIZE),
      });
      if (search.trim()) params.set("search", search.trim());
      if (type !== "ALL") params.set("type", type);
      const response = await Axios.get(`/media?${params.toString()}`, {
        withCredentials: true,
      });
      const next = unwrap(response.data);
      setItems(next.items);
      setMeta(next.meta);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // Search is debounced below so the API is not called for every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, type]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query]);

  const visibleStats = useMemo(
    () => ({
      images: items.filter((item) => item.type === "IMAGE").length,
      videos: items.filter((item) => item.type === "VIDEO").length,
      documents: items.filter((item) => item.type === "DOCUMENT").length,
    }),
    [items],
  );

  const chooseFile = (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error(
        "Unsupported file type. Use JPG, PNG, WEBP, AVIF, GIF, MP4 or PDF.",
      );
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("File size must be 10 MB or less.");
      return;
    }
    setSelectedFile(file);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) =>
    chooseFile(event.target.files?.[0]);

  const upload = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedFile) {
      toast.error("Please choose a file first.");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", selectedFile);
      await Axios.post("/media/upload", body, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Media uploaded successfully.");
      closeUpload();
      setPage(1);
      await load(1);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const updateMedia = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editItem) return;
    const form = new FormData(event.currentTarget);
    const fileName = String(form.get("fileName") || "").trim();
    const nextType = String(form.get("type") || editItem.type) as MediaType;
    setActionId(editItem.id);
    try {
      await Axios.patch(
        `/media/${editItem.id}`,
        { fileName: fileName || null, type: nextType },
        { withCredentials: true },
      );
      toast.success("Media details updated.");
      setEditItem(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const remove = async (item: MediaItem) => {
    const result = await Swal.fire({
      title: "Delete this media?",
      text: "This will remove the database record and the Cloudinary asset. Any page still using this URL may lose its image.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;

    setActionId(item.id);
    try {
      await Axios.delete(`/media/${item.id}`, { withCredentials: true });
      toast.success("Media deleted successfully.");
      setViewItem(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Media URL copied.");
    } catch {
      toast.error("Could not copy the URL.");
    }
  };

  const closeUpload = () => {
    setUploadOpen(false);
    setSelectedFile(null);
    setDragActive(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <section className="mx-auto max-w-[1600px] space-y-5 p-3 sm:p-5 lg:p-6 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Content &amp; CMS</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-secondary">
            Media library
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Upload, preview and organize the images, videos and documents used
            across your store.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="h-10 gap-2">
          <UploadCloud className="size-4" /> Upload media
        </Button>
      </div>

      {hasSettingsSummary && <SettingsSummary settings={settings} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Total assets"
          value={meta.total}
          icon={<FileImage className="size-4" />}
          accent
        />
        <Stat
          label="Images on this page"
          value={visibleStats.images}
          icon={<ImagePlus className="size-4" />}
        />
        <Stat
          label="Videos on this page"
          value={visibleStats.videos}
          icon={<Film className="size-4" />}
        />
        <Stat
          label="Documents on this page"
          value={visibleStats.documents}
          icon={<FileText className="size-4" />}
        />
      </div>

      <Card className="border-0 shadow-lg">
        <CardContent className="p-0">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex w-full max-w-xl items-center gap-2">
              <div className="flex min-h-9 flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Type to search by filename, URL or public ID..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <BrandSelect
                value={type}
                onChange={(event) => {
                  setType(event.target.value as "ALL" | MediaType);
                  setPage(1);
                }}
                className="h-9 rounded-lg border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                aria-label="Filter media type"
              >
                <option value="ALL">All types</option>
                <option value="IMAGE">Images</option>
                <option value="VIDEO">Videos</option>
                <option value="DOCUMENT">Documents</option>
              </BrandSelect>
              <Button
                variant="outline"
                size="icon"
                onClick={() => void load()}
                disabled={loading}
                aria-label="Refresh media"
              >
                <RefreshCw
                  className={loading ? "size-4 animate-spin" : "size-4"}
                />
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              hasFilter={Boolean(search || type !== "ALL")}
              onUpload={() => setUploadOpen(true)}
            />
          ) : (
            <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
              {items.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  actionId={actionId}
                  onView={() => setViewItem(item)}
                  onEdit={() => setEditItem(item)}
                  onDelete={() => void remove(item)}
                  onCopy={() => void copyUrl(item.url)}
                />
              ))}
            </div>
          )}

          <Pagination
            page={meta.page}
            totalPages={meta.totalPage}
            total={meta.total}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      {uploadOpen && (
        <Modal
          title="Upload media"
          subtitle="Add an asset to your Cloudinary media library"
          onClose={closeUpload}
        >
          <form onSubmit={upload} className="space-y-5">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                chooseFile(event.dataTransfer.files[0]);
              }}
              className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${dragActive ? "border-primary bg-primary/5" : "border-primary/25 bg-primary/[0.02]"}`}
            >
              <UploadCloud className="mx-auto size-10 text-primary" />
              <p className="mt-3 text-sm font-semibold text-secondary">
                Drop a file here or browse
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                JPG, PNG, WEBP, AVIF, GIF, MP4 or PDF · Maximum 10 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                onChange={onFileChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose file
              </Button>
            </div>
            {selectedFile && (
              <SelectedFile
                file={selectedFile}
                onRemove={() => {
                  setSelectedFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              />
            )}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={closeUpload}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!selectedFile || uploading}
                className="min-w-28"
              >
                {uploading && <Loader2 className="animate-spin" />}
                {uploading ? "Uploading..." : "Upload"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {editItem && (
        <Modal
          title="Edit media details"
          subtitle="Update the library metadata without re-uploading"
          onClose={() => setEditItem(null)}
        >
          <form onSubmit={updateMedia} className="space-y-4">
            <MediaPreview item={editItem} className="h-44" />
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-secondary">
                Filename
              </span>
              <Input
                name="fileName"
                defaultValue={editItem.fileName || ""}
                placeholder="Optional filename"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-secondary">
                Media type
              </span>
              <BrandSelect
                name="type"
                defaultValue={editItem.type}
                className="h-9 w-full rounded-lg border bg-white px-3 text-sm"
              >
                <option value="IMAGE">Image</option>
                <option value="VIDEO">Video</option>
                <option value="DOCUMENT">Document</option>
              </BrandSelect>
            </label>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditItem(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={actionId === editItem.id}>
                {actionId === editItem.id && (
                  <Loader2 className="animate-spin" />
                )}
                Save changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {viewItem && (
        <Modal
          title={viewItem.fileName || "Media details"}
          subtitle="Asset information"
          onClose={() => setViewItem(null)}
        >
          <MediaPreview item={viewItem} className="h-64" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Detail label="Type" value={viewItem.type} />
            <Detail label="Size" value={formatBytes(viewItem.size)} />
            <Detail label="Uploaded" value={formatDate(viewItem.createdAt)} />
            <Detail
              label="Uploaded by"
              value={viewItem.uploadedBy?.name || "Unknown"}
            />
          </div>
          <div className="mt-4 rounded-xl bg-muted/40 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Asset URL
            </p>
            <p className="mt-1 break-all text-xs text-secondary">
              {viewItem.url}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button
              variant="outline"
              onClick={() => void copyUrl(viewItem.url)}
            >
              <Clipboard />
              Copy URL
            </Button>
            <Button variant="outline" onClick={() => setEditItem(viewItem)}>
              <Pencil />
              Edit
            </Button>
            <Button
              variant="destructive"
              onClick={() => void remove(viewItem)}
              disabled={actionId === viewItem.id}
            >
              {actionId === viewItem.id ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Delete
            </Button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function MediaCard({
  item,
  actionId,
  onView,
  onEdit,
  onDelete,
  onCopy,
}: {
  item: MediaItem;
  actionId: string | null;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCopy: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-xl border bg-card transition hover:-translate-y-0.5 hover:shadow-md">
      <button type="button" onClick={onView} className="block w-full text-left">
        <MediaPreview item={item} className="h-44" />
      </button>
      <div className="space-y-3 p-3">
        <div className="min-w-0">
          <p
            className="truncate text-sm font-semibold text-secondary"
            title={item.fileName || item.url}
          >
            {item.fileName || "Untitled asset"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {item.type} · {formatBytes(item.size)}
          </p>
        </div>
        <div className="flex items-center justify-between border-t pt-2">
          <button
            type="button"
            onClick={onCopy}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
          >
            <Clipboard className="size-3.5" /> Copy URL
          </button>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onEdit}
              aria-label="Edit media"
            >
              <Pencil />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="text-destructive hover:text-destructive"
              onClick={onDelete}
              disabled={actionId === item.id}
              aria-label="Delete media"
            >
              {actionId === item.id ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

function MediaPreview({
  item,
  className = "",
}: {
  item: MediaItem;
  className?: string;
}) {
  if (item.type === "IMAGE")
    return (
      <div className={`relative overflow-hidden bg-muted/30 ${className}`}>
        <Image
          src={item.url}
          alt={item.fileName || "Uploaded media"}
          fill
          sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
          unoptimized
          className="object-cover"
        />
      </div>
    );
  if (item.type === "VIDEO")
    return (
      <div className={`overflow-hidden bg-secondary/5 ${className}`}>
        <video
          src={item.url}
          controls
          preload="metadata"
          className="h-full w-full object-contain"
        />
      </div>
    );
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-rose-50 text-rose-600 ${className}`}
    >
      <FileText className="size-12" />
      <span className="text-xs font-medium">PDF document</span>
    </div>
  );
}

function SettingsSummary({ settings }: { settings: SiteSettings }) {
  const hasIdentity = Boolean(settings.siteName || settings.logo);
  const hasContact = Boolean(
    settings.whatsappNumber ||
    settings.phone ||
    settings.email ||
    settings.address ||
    settings.businessHours ||
    settings.messengerLink,
  );
  const hasFooter = Boolean(
    settings.footerText ||
    settings.googleMapEmbed ||
    settings.gaId ||
    settings.gscId ||
    settings.fbPixelId,
  );

  if (!hasIdentity && !hasContact && !hasFooter) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-3 mb-4">
      {hasIdentity && (
        <Card className="border-0 shadow-sm">
          <CardContent className="space-y-3 p-4">
            <p className="text-sm font-semibold text-secondary">
              Store identity
            </p>
            {settings.logo && (
              <div className="flex items-center gap-3">
                <div className="relative size-14 overflow-hidden rounded-lg bg-muted/10">
                  <Image
                    src={settings.logo}
                    alt={settings.siteName || "Store logo"}
                    fill
                    sizes="56px"
                    className="object-cover"
                    onError={(event) => {
                      event.currentTarget.src =
                        "/assets/logo/shopflow-logo.png";
                    }}
                  />
                </div>
                <div className="min-w-0">
                  {settings.siteName && (
                    <p className="truncate text-sm font-semibold text-secondary">
                      {settings.siteName}
                    </p>
                  )}
                  {settings.messengerLink && (
                    <p className="text-xs text-muted-foreground truncate">
                      {settings.messengerLink}
                    </p>
                  )}
                </div>
              </div>
            )}
            {!settings.logo && settings.siteName && (
              <p className="text-sm text-secondary">{settings.siteName}</p>
            )}
          </CardContent>
        </Card>
      )}
      {hasContact && (
        <Card className="border-0 shadow-sm">
          <CardContent className="space-y-3 p-4">
            <p className="text-sm font-semibold text-secondary">
              Contact & communication
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              {settings.whatsappNumber && (
                <p>WhatsApp: {settings.whatsappNumber}</p>
              )}
              {settings.phone && <p>Phone: {settings.phone}</p>}
              {settings.email && <p>Email: {settings.email}</p>}
              {settings.address && <p>Address: {settings.address}</p>}
              {settings.businessHours && <p>Hours: {settings.businessHours}</p>}
            </div>
          </CardContent>
        </Card>
      )}
      {hasFooter && (
        <Card className="border-0 shadow-sm">
          <CardContent className="space-y-3 p-4">
            <p className="text-sm font-semibold text-secondary">
              Footer & tracking
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              {settings.footerText && <p>{settings.footerText}</p>}
              {settings.googleMapEmbed && <p>Map embed configured</p>}
              {settings.gaId && <p>GA ID: {settings.gaId}</p>}
              {settings.gscId && <p>Search Console ID: {settings.gscId}</p>}
              {settings.fbPixelId && (
                <p>Facebook Pixel: {settings.fbPixelId}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  accent?: boolean;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p
            className={`mt-2 text-2xl font-semibold ${accent ? "text-primary" : "text-secondary"}`}
          >
            {value}
          </p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium text-secondary">{value}</p>
    </div>
  );
}
function SelectedFile({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const preview = useObjectUrl(file);
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-2.5">
      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted/30">
        {file.type.startsWith("image/") && preview ? (
          <Image
            src={preview}
            alt={file.name}
            fill
            sizes="56px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-primary">
            <File className="size-6" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-secondary">
          {file.name}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatBytes(file.size)} · Ready to upload
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onRemove}
        aria-label="Remove selected file"
      >
        <X />
      </Button>
    </div>
  );
}
function useObjectUrl(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-primary">{subtitle}</p>
            <h2 className="mt-1 text-2xl font-semibold text-secondary">
              {title}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X />
          </Button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
function EmptyState({
  hasFilter,
  onUpload,
}: {
  hasFilter: boolean;
  onUpload: () => void;
}) {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <ImagePlus className="size-8" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-secondary">
        {hasFilter ? "No matching media" : "Your media library is empty"}
      </h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        {hasFilter
          ? "Try a different search term or filter."
          : "Upload your first asset to use it across products, categories and content."}
      </p>
      {!hasFilter && (
        <Button onClick={onUpload} className="mt-5 gap-2">
          <UploadCloud className="size-4" /> Upload media
        </Button>
      )}
    </div>
  );
}
function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border">
      <div className="h-44 bg-muted/50" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-3/4 rounded bg-muted/60" />
        <div className="h-3 w-1/2 rounded bg-muted/50" />
        <div className="mt-4 h-7 rounded bg-muted/50" />
      </div>
    </div>
  );
}
function formatBytes(bytes: number | null) {
  if (!bytes) return "Unknown size";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}
function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
}
