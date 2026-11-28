"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode, RefObject } from "react";
import type { AxiosError } from "axios";
import Swal from "sweetalert2";
import {
  FileImage,
  ImagePlus,
  Link as LinkIcon,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";

import Axios from "@/hooks/useAxios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Image from "next/image";

type Settings = {
  id: string;
  siteName: string;
  logo: string | null;
  favicon: string | null;
  whatsappNumber: string;
  messengerLink: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  youtubeUrl: string | null;
  email: string | null;
  phone: string | null;
  insideDhakaDeliveryFee: number;
  outsideDhakaDeliveryFee: number;
  freeDeliveryActive: boolean;
  freeDeliveryMode: "ALL" | "SELECTED";
  address: string | null;
  googleMapEmbed: string | null;
  businessHours: string | null;
  topNavbarItems: string | null;
  footerText: string | null;
  gaId: string | null;
  gscId: string | null;
  fbPixelId: string | null;
  updatedAt?: string;
};

type BannerPosition = "HERO" | "PROMO" | "SIDEBAR";
type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  image: string;
  buttonText: string | null;
  buttonLink: string | null;
  position: BannerPosition;
  sortOrder: number;
  isActive: boolean;
  startAt: string | null;
  expiryAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type SettingsForm = Omit<Settings, "id" | "updatedAt" | "insideDhakaDeliveryFee" | "outsideDhakaDeliveryFee"> & {
  insideDhakaDeliveryFee: string;
  outsideDhakaDeliveryFee: string;
};
type BannerForm = Omit<Banner, "id" | "createdAt" | "updatedAt">;

const emptySettings: SettingsForm = {
  siteName: "Shop Flow",
  logo: "",
  favicon: "",
  whatsappNumber: "",
  messengerLink: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",
  email: "",
  phone: "",
  insideDhakaDeliveryFee: "70",
  outsideDhakaDeliveryFee: "130",
  freeDeliveryActive: false,
  freeDeliveryMode: "ALL",
  address: "",
  googleMapEmbed: "",
  businessHours: "",
  topNavbarItems: "",
  footerText: "",
  gaId: "",
  gscId: "",
  fbPixelId: "",
};

const emptyBanner: BannerForm = {
  title: "",
  subtitle: "",
  image: "",
  buttonText: "",
  buttonLink: "",
  position: "HERO",
  sortOrder: 0,
  isActive: true,
  startAt: null,
  expiryAt: null,
};

const acceptedImageTypes = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];

const errorMessage = (error: unknown) =>
  (error as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Unable to complete the request.";

const dataOf = (value: unknown) =>
  (value as { data?: unknown })?.data ?? value;

const settingsFrom = (value: unknown): SettingsForm => {
  const source = (dataOf(value) || {}) as Partial<Settings>;
  return Object.fromEntries(
    Object.keys(emptySettings).map((key) => [
      key,
      source[key as keyof SettingsForm] ?? emptySettings[key as keyof SettingsForm],
    ])
  ) as SettingsForm;
};

const bannerListFrom = (value: unknown): Banner[] => {
  const data = dataOf(value) as { items?: Banner[] } | Banner[];
  return Array.isArray(data) ? data : data?.items ?? [];
};

export default function SettingsManagement({
  initialSection = "settings",
}: {
  initialSection?: "settings" | "banners";
}) {
  const [settings, setSettings] = useState<SettingsForm>(emptySettings);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bannerLoading, setBannerLoading] = useState(true);
  const [bannerSaving, setBannerSaving] = useState(false);
  const [bannerModal, setBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [bannerForm, setBannerForm] = useState<BannerForm>(emptyBanner);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const bannerImageRef = useRef<HTMLInputElement | null>(null);

  const topNavbarItems = useMemo(
    () =>
      settings.topNavbarItems !== null && settings.topNavbarItems !== undefined
        ? settings.topNavbarItems.split(/\r?\n/)
        : [""],
    [settings.topNavbarItems]
  );

  const loadSettings = async () => {
    setLoading(true);
    try {
      const response = await Axios.get("/settings");
      setSettings(settingsFrom(response.data));
    } catch (error) {
      const status = (error as AxiosError)?.response?.status;
      if (status !== 404) toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const loadBanners = async () => {
    setBannerLoading(true);
    try {
      const response = await Axios.get("/banners?limit=100");
      setBanners(bannerListFrom(response.data));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBannerLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSettings();
      void loadBanners();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const updateSetting = (key: keyof SettingsForm, value: string) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const updateTopNavbarItems = (items: string[]) =>
    updateSetting("topNavbarItems", items.join("\n"));

  const updateTopNavbarItem = (index: number, value: string) => {
    updateTopNavbarItems(
      topNavbarItems.map((item, itemIndex) =>
        itemIndex === index ? value : item
      )
    );
  };

  const addTopNavbarItem = () => updateTopNavbarItems([...topNavbarItems, ""]);

  const removeTopNavbarItem = (index: number) => {
    const nextItems = topNavbarItems.filter(
      (_, itemIndex) => itemIndex !== index
    );
    updateTopNavbarItems(nextItems);
  };

  const uploadImage = async (file: File) => {
    if (!acceptedImageTypes.includes(file.type))
      throw new Error("Use JPG, PNG, WEBP, AVIF or GIF images only.");
    if (file.size > 10 * 1024 * 1024)
      throw new Error("Image size must be 10 MB or less.");
    
    const body = new FormData();
    body.append("file", file);
    
    const response = await Axios.post("/media/upload", body, {
      withCredentials: true,
      headers: { "Content-Type": "multipart/form-data" },
    });
    
    return (dataOf(response.data) as { url: string }).url;
  };

  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    if (!settings.siteName.trim() || !settings.whatsappNumber.trim()) {
      toast.error("Site name and WhatsApp number are required.");
      return;
    }
    setSaving(true);
    try {
      const cleanedNavbarItems = topNavbarItems
        .filter((item) => item.trim() !== "")
        .join("\n");
      const payload = {
        ...settings,
        topNavbarItems: cleanedNavbarItems,
      } as Record<string, string | number | boolean | null>;
      payload.insideDhakaDeliveryFee = Number(settings.insideDhakaDeliveryFee);
      payload.outsideDhakaDeliveryFee = Number(settings.outsideDhakaDeliveryFee);

      if (logoFile) payload.logo = await uploadImage(logoFile);
      if (faviconFile) payload.favicon = await uploadImage(faviconFile);

      const response = await Axios.put("/settings", payload, {
        withCredentials: true,
      });

      setSettings(settingsFrom(response.data));
      setLogoFile(null);
      setFaviconFile(null);
      window.dispatchEvent(
        new CustomEvent("site-settings-updated", {
          detail: dataOf(response.data),
        }),
      );
      toast.success("Settings saved successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error && !("response" in error)
          ? error.message
          : errorMessage(error)
      );
    } finally {
      setSaving(false);
    }
  };

  const openBanner = (banner?: Banner) => {
    setEditingBanner(banner ?? null);
    setBannerForm(
      banner
        ? {
            title: banner.title,
            subtitle: banner.subtitle || "",
            image: banner.image,
            buttonText: banner.buttonText || "",
            buttonLink: banner.buttonLink || "",
            position: banner.position,
            sortOrder: banner.sortOrder,
            isActive: banner.isActive,
            startAt: toInputDate(banner.startAt),
            expiryAt: toInputDate(banner.expiryAt),
          }
        : emptyBanner
    );
    setBannerFile(null);
    setBannerModal(true);
  };

  const setBanner = (
    key: keyof BannerForm,
    value: string | number | boolean | null
  ) => setBannerForm((current) => ({ ...current, [key]: value } as BannerForm));

  const saveBanner = async (event: FormEvent) => {
    event.preventDefault();
    if (!bannerForm.title.trim() || (!bannerForm.image && !bannerFile)) {
      toast.error("Banner title and image are required.");
      return;
    }
    setBannerSaving(true);
    let image = bannerForm.image;
    try {
      if (bannerFile) image = await uploadImage(bannerFile);
      const payload = {
        ...bannerForm,
        image,
        sortOrder: Number(bannerForm.sortOrder) || 0,
        startAt: bannerForm.startAt || null,
        expiryAt: bannerForm.expiryAt || null,
      };

      if (editingBanner) {
        await Axios.patch(`/banners/${editingBanner.id}`, payload, {
          withCredentials: true,
        });
      } else {
        await Axios.post("/banners", payload, { withCredentials: true });
      }

      toast.success(
        editingBanner
          ? "Banner updated successfully."
          : "Banner created successfully."
      );
      setBannerModal(false);
      await loadBanners();
    } catch (error) {
      toast.error(
        error instanceof Error && !("response" in error)
          ? error.message
          : errorMessage(error)
      );
    } finally {
      setBannerSaving(false);
    }
  };

  const removeBanner = async (banner: Banner) => {
    const result = await Swal.fire({
      title: "Delete this banner?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;

    setActionId(banner.id);
    try {
      await Axios.delete(`/banners/${banner.id}`, { withCredentials: true });
      toast.success("Banner deleted successfully.");
      await loadBanners();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const toggleBanner = async (banner: Banner) => {
    setActionId(banner.id);
    try {
      await Axios.patch(
        `/banners/${banner.id}`,
        { isActive: !banner.isActive },
        { withCredentials: true }
      );
      setBanners((current) =>
        current.map((item) =>
          item.id === banner.id ? { ...item, isActive: !item.isActive } : item
        )
      );
      toast.success(
        `Banner ${banner.isActive ? "deactivated" : "activated"}.`
      );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const activeBanners = useMemo(
    () => banners.filter((banner) => banner.isActive).length,
    [banners]
  );

  return (
    <section className="mx-auto max-w-[1500px] space-y-6 p-3 sm:p-5 lg:p-6 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Content &amp; CMS</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-secondary">
            Settings
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage your store identity, communication channels, business details
            and promotional banners.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            void loadSettings();
            void loadBanners();
          }}
          disabled={loading || bannerLoading}
          className="h-9 gap-2"
        >
          <RefreshCw
            className={loading || bannerLoading ? "size-4 animate-spin" : "size-4"}
          />
          Refresh
        </Button>
      </div>

      {initialSection === "settings" && (
        <SettingsFormCard
          settings={settings}
          topNavbarItems={topNavbarItems}
          loading={loading}
          saving={saving}
          logoFile={logoFile}
          faviconFile={faviconFile}
          onChange={updateSetting}
          onFreeDeliveryActiveChange={(value) => setSettings((current) => ({ ...current, freeDeliveryActive: value }))}
          onFreeDeliveryModeChange={(value) => setSettings((current) => ({ ...current, freeDeliveryMode: value }))}
          onTopNavbarItemChange={updateTopNavbarItem}
          onTopNavbarItemAdd={addTopNavbarItem}
          onTopNavbarItemRemove={removeTopNavbarItem}
          onLogo={setLogoFile}
          onFavicon={setFaviconFile}
          onSave={saveSettings}
        />
      )}

      <BannerSection
        banners={banners}
        loading={bannerLoading}
        activeCount={activeBanners}
        actionId={actionId}
        onAdd={() => openBanner()}
        onEdit={openBanner}
        onDelete={(banner) => void removeBanner(banner)}
        onToggle={(banner) => void toggleBanner(banner)}
      />

      {bannerModal && (
        <BannerModal
          form={bannerForm}
          editing={Boolean(editingBanner)}
          file={bannerFile}
          saving={bannerSaving}
          imageRef={bannerImageRef}
          onChange={setBanner}
          onFile={(event) => setBannerFile(event.target.files?.[0] || null)}
          onSave={saveBanner}
          onClose={() => setBannerModal(false)}
        />
      )}
    </section>
  );
}

function SettingsFormCard({
  settings,
  topNavbarItems,
  loading,
  saving,
  logoFile,
  faviconFile,
  onChange,
  onFreeDeliveryActiveChange,
  onFreeDeliveryModeChange,
  onTopNavbarItemChange,
  onTopNavbarItemAdd,
  onTopNavbarItemRemove,
  onLogo,
  onFavicon,
  onSave,
}: {
  settings: SettingsForm;
  topNavbarItems: string[];
  loading: boolean;
  saving: boolean;
  logoFile: File | null;
  faviconFile: File | null;
  onChange: (key: keyof SettingsForm, value: string) => void;
  onFreeDeliveryActiveChange: (value: boolean) => void;
  onFreeDeliveryModeChange: (value: "ALL" | "SELECTED") => void;
  onTopNavbarItemChange: (index: number, value: string) => void;
  onTopNavbarItemAdd: () => void;
  onTopNavbarItemRemove: (index: number) => void;
  onLogo: (file: File | null) => void;
  onFavicon: (file: File | null) => void;
  onSave: (event: FormEvent) => void;
}) {
  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="flex min-h-80 items-center justify-center text-muted-foreground">
          <Loader2 className="mr-2 animate-spin" />
          Loading settings...
        </CardContent>
      </Card>
    );
  }

  const field = (
    key: keyof SettingsForm,
    label: string,
    placeholder = "",
    type = "text"
  ) => (
    <label className="space-y-1.5">
      <span className="text-xs font-medium text-secondary">{label}</span>
      <Input
        type={type}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? 1 : undefined}
        value={String(settings[key] ?? "")}
        onChange={(event) => onChange(key, event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-lg text-secondary">
          <Settings2 className="size-5 text-primary" />
          Store settings
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          This is a singleton record. Saving updates the same settings record
          each time.
        </p>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={onSave} className="space-y-7">
          <SettingsGroup title="Store identity" icon={<FileImage className="size-4" />}>
            <div className="grid gap-4 md:grid-cols-2">
              {field("siteName", "Site name *", "Shop Flow")}
              <ImageField
                label="Store logo"
                current={settings.logo}
                file={logoFile}
                onFile={onLogo}
              />
              <ImageField
                label="Favicon"
                current={settings.favicon}
                file={faviconFile}
                onFile={onFavicon}
              />
            </div>
          </SettingsGroup>

          <SettingsGroup
            title="Contact & communication"
            icon={<MessageCircle className="size-4" />}
          >
            <div className="grid gap-4 md:grid-cols-2">
              {field("whatsappNumber", "WhatsApp number *", "01XXXXXXXXX")}
              {field("phone", "Phone number", "096XXXXXXXX")}
              {field("email", "Email address", "hello@example.com", "email")}
              {field("address", "Business address", "Your store address")}
              {field("businessHours", "Business hours", "Sat–Thu, 10:00 AM–8:00 PM")}
            </div>
            <div className="mt-4 block space-y-1.5">
              <span className="text-xs font-medium text-secondary">
                Top navbar scrolling items
              </span>
              <div className="space-y-2">
                {topNavbarItems.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={item}
                      onChange={(event) =>
                        onTopNavbarItemChange(index, event.target.value)
                      }
                      placeholder="E.g. Premium quality product"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0 text-destructive hover:text-destructive"
                      onClick={() => onTopNavbarItemRemove(index)}
                      aria-label="Remove item"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onTopNavbarItemAdd}
                className="mt-2 gap-1 text-xs"
              >
                <Plus className="size-3" /> Add item
              </Button>
            </div>
          </SettingsGroup>

          <SettingsGroup title="Delivery fees" icon={<Settings2 className="size-4" />}>
            <p className="mb-4 text-sm text-muted-foreground">Product page-এর Cash on Delivery order-এ এই চার্জ দেখাবে এবং server মোট bill হিসাব করার সময় একই charge যোগ করবে।</p>
            <div className="grid gap-4 md:grid-cols-2">
              {field("insideDhakaDeliveryFee", "ঢাকার ভেতরের ডেলিভারি চার্জ (৳)", "70", "number")}
              {field("outsideDhakaDeliveryFee", "ঢাকার বাইরের ডেলিভারি চার্জ (৳)", "130", "number")}
            </div>
          </SettingsGroup>

          <SettingsGroup title="Free delivery campaign" icon={<ShieldCheck className="size-4" />}>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <input type="checkbox" checked={settings.freeDeliveryActive} onChange={(event) => onFreeDeliveryActiveChange(event.target.checked)} className="mt-1 size-4 accent-emerald-700" />
              <span><span className="block text-sm font-semibold text-secondary">Free delivery campaign চালু</span><span className="mt-1 block text-xs leading-5 text-secondary/65">Campaign বন্ধ থাকলে checkout-এ সাধারণ delivery charge দেখাবে।</span></span>
            </label>
            <label className="mt-4 block max-w-xl space-y-1.5"><span className="text-xs font-medium text-secondary">Campaign applies to</span><select value={settings.freeDeliveryMode} onChange={(event) => onFreeDeliveryModeChange(event.target.value as "ALL" | "SELECTED")} className="h-11 w-full rounded-lg border bg-white px-3 text-sm"><option value="ALL">সব পণ্য — সারা বাংলাদেশে ফ্রি ডেলিভারি</option><option value="SELECTED">শুধু product editor-এ নির্বাচিত পণ্য</option></select></label>
          </SettingsGroup>

          <SettingsGroup title="Social links" icon={<LinkIcon className="size-4" />}>
            <div className="grid gap-4 md:grid-cols-2">
              {field("messengerLink", "Messenger link", "https://m.me/...")}
              {field("facebookUrl", "Facebook URL", "https://facebook.com/...")}
              {field("instagramUrl", "Instagram URL", "https://instagram.com/...")}
              {field("tiktokUrl", "TikTok URL", "https://tiktok.com/@...")}
              {field("youtubeUrl", "YouTube URL", "https://youtube.com/...")}
            </div>
          </SettingsGroup>

          <SettingsGroup
            title="Footer & tracking"
            icon={<ShieldCheck className="size-4" />}
          >
            <div className="grid gap-4 md:grid-cols-3">
              {field("gaId", "Google Analytics ID", "G-XXXXXXXXXX")}
              {field("gscId", "Search Console ID", "e.g. sc-domain:shopflow.com")}
              {field("fbPixelId", "Facebook Pixel ID", "e.g. 123456789012345")}
            </div>
            <label className="mt-4 block space-y-1.5">
              <span className="text-xs font-medium text-secondary">
                Google Map embed URL
              </span>
              <textarea
                value={settings.googleMapEmbed || ""}
                onChange={(event) => onChange("googleMapEmbed", event.target.value)}
                rows={2}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Paste your Google Maps embed URL"
              />
            </label>
            <label className="mt-4 block space-y-1.5">
              <span className="text-xs font-medium text-secondary">Footer text</span>
              <textarea
                value={settings.footerText || ""}
                onChange={(event) => onChange("footerText", event.target.value)}
                rows={3}
                className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Short description shown in the footer"
              />
            </label>
          </SettingsGroup>

          <div className="flex justify-end border-t pt-5">
            <Button type="submit" disabled={saving} className="min-w-36 gap-2">
              {saving ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function SettingsGroup({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-semibold text-secondary">
        <span className="text-primary">{icon}</span>
        {title}
      </div>
      {children}
    </div>
  );
}

function ImageField({
  label,
  current,
  file,
  onFile,
}: {
  label: string;
  current: string | null;
  file: File | null;
  onFile: (file: File | null) => void;
}) {
  const preview = useObjectUrl(file);
  return (
    <label className="space-y-1.5">
      <span className="text-xs font-medium text-secondary">{label}</span>
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-primary/30 bg-primary/[0.02] p-3">
        <div
          className={`relative flex ${
            label === "Store logo" ? "size-20" : "size-14"
          } shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-primary/10`}
        >
          {preview || current ? (
            <Image
              src={preview || current || ""}
              alt={label}
              fill
              sizes={label === "Store logo" ? "80px" : "56px"}
              unoptimized
              className="object-contain p-1"
              onError={(event) => {
                event.currentTarget.src =
                  label === "Store logo"
                    ? "/assets/logo/shopflow-logo.png"
                    : "/favicon.ico";
              }}
            />
          ) : (
            <ImagePlus className="size-5 text-primary" />
          )}
        </div>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {file?.name ||
            (current ? "Current image will be kept" : "No image selected")}
        </span>
        <span className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white">
          Browse
          <input
            type="file"
            accept={acceptedImageTypes.join(",")}
            className="sr-only"
            onChange={(event) => onFile(event.target.files?.[0] || null)}
          />
        </span>
      </div>
    </label>
  );
}

function BannerSection({
  banners,
  loading,
  activeCount,
  actionId,
  onAdd,
  onEdit,
  onDelete,
  onToggle,
}: {
  banners: Banner[];
  loading: boolean;
  activeCount: number;
  actionId: string | null;
  onAdd: () => void;
  onEdit: (banner: Banner) => void;
  onDelete: (banner: Banner) => void;
  onToggle: (banner: Banner) => void;
}) {
  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="flex flex-col gap-4 border-b sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg text-secondary">
            <ImagePlus className="size-5 text-primary" />
            Banners
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage hero, promotional and sidebar banners from the Settings module.
          </p>
        </div>
        <Button onClick={onAdd} className="gap-2">
          <Plus className="size-4" />
          Add banner
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-2 border-b sm:grid-cols-4">
          <MiniStat label="Total banners" value={banners.length} />
          <MiniStat label="Active" value={activeCount} accent />
          <MiniStat
            label="Hero"
            value={banners.filter((item) => item.position === "HERO").length}
          />
          <MiniStat
            label="Promo"
            value={banners.filter((item) => item.position === "PROMO").length}
          />
        </div>
        {loading ? (
          <div className="flex min-h-60 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 animate-spin" />
            Loading banners...
          </div>
        ) : banners.length === 0 ? (
          <div className="flex min-h-60 flex-col items-center justify-center p-6 text-center">
            <ImagePlus className="size-10 text-primary/50" />
            <p className="mt-3 font-semibold text-secondary">No banners yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first homepage or promotional banner.
            </p>
            <Button onClick={onAdd} variant="outline" className="mt-4">
              Add banner
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {banners.map((banner) => (
              <BannerCard
                key={banner.id}
                banner={banner}
                actionId={actionId}
                onEdit={() => onEdit(banner)}
                onDelete={() => onDelete(banner)}
                onToggle={() => onToggle(banner)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MiniStat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="border-r p-3 last:border-r-0 sm:p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={`mt-1 text-xl font-semibold ${
          accent ? "text-primary" : "text-secondary"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function BannerCard({
  banner,
  actionId,
  onEdit,
  onDelete,
  onToggle,
}: {
  banner: Banner;
  actionId: string | null;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  return (
    <article className="group overflow-hidden rounded-xl border bg-card transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-52 overflow-hidden bg-muted/30">
        <Image
          src={banner.image}
          alt={banner.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(event) => {
            event.currentTarget.src = "/assets/banner/banner1.png";
          }}
        />
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            banner.isActive
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {banner.isActive ? "ACTIVE" : "INACTIVE"}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold text-secondary">
              {banner.title}
            </h3>
            <span className="shrink-0 rounded-md bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">
              {banner.position}
            </span>
          </div>
          <p className="mt-1 min-h-5 truncate text-xs text-muted-foreground">
            {banner.subtitle || "No subtitle"}
          </p>
        </div>
        <div className="flex items-center justify-between border-t pt-3">
          <button
            type="button"
            onClick={onToggle}
            disabled={actionId === banner.id}
            className="text-xs font-medium text-muted-foreground hover:text-primary"
          >
            {actionId === banner.id
              ? "Updating..."
              : banner.isActive
              ? "Deactivate"
              : "Activate"}
          </button>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onEdit}
              aria-label="Edit banner"
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-destructive hover:text-destructive"
              onClick={onDelete}
              disabled={actionId === banner.id}
              aria-label="Delete banner"
            >
              {actionId === banner.id ? (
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

function BannerModal({
  form,
  editing,
  file,
  saving,
  imageRef,
  onChange,
  onFile,
  onSave,
  onClose,
}: {
  form: BannerForm;
  editing: boolean;
  file: File | null;
  saving: boolean;
  imageRef: RefObject<HTMLInputElement | null>;
  onChange: (
    key: keyof BannerForm,
    value: string | number | boolean | null
  ) => void;
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
  onSave: (event: FormEvent) => void;
  onClose: () => void;
}) {
  const preview = useObjectUrl(file);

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
        className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-primary">
              {editing ? "Update banner" : "Create banner"}
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-secondary">
              {editing ? "Edit banner" : "Add new banner"}
            </h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>
        <form onSubmit={onSave} className="mt-5 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-secondary">
              Banner image *
            </span>
            <div className="relative h-52 overflow-hidden rounded-xl border border-dashed border-primary/30 bg-primary/[0.02]">
              {preview || form.image ? (
                <Image
                  src={preview || form.image}
                  alt="Banner preview"
                  fill
                  sizes="(max-width: 768px) 100vw, 672px"
                  unoptimized
                  className="object-cover"
                  onError={(event) => {
                    event.currentTarget.src = "/assets/banner/banner1.png";
                  }}
                />
              ) : (
                <div className="flex h-48 flex-col items-center justify-center text-primary">
                  <UploadCloud className="size-8" />
                  <span className="mt-2 text-xs text-muted-foreground">
                    Choose a banner image
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => imageRef.current?.click()}
                className="absolute bottom-3 right-3 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white shadow"
              >
                {file ? "Change image" : "Browse image"}
              </button>
              <input
                ref={imageRef}
                type="file"
                accept={acceptedImageTypes.join(",")}
                onChange={onFile}
                className="sr-only"
              />
            </div>
            {file && (
              <span className="block truncate text-xs text-muted-foreground">
                Selected: {file.name}
              </span>
            )}
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title *">
              <Input
                value={form.title}
                onChange={(event) => onChange("title", event.target.value)}
                required
                placeholder="e.g. Eid Sale – Up to 30% Off"
              />
            </Field>
            <Field label="Position">
              <BrandSelect
                value={form.position}
                onChange={(event) => onChange("position", event.target.value)}
                className="h-8 w-full rounded-lg border bg-white px-2.5 text-sm"
              >
                <option value="HERO">Hero</option>
                <option value="PROMO">Promo</option>
                <option value="SIDEBAR">Sidebar</option>
              </BrandSelect>
            </Field>
          </div>
          <Field label="Subtitle">
            <Input
              value={form.subtitle || ""}
              onChange={(event) => onChange("subtitle", event.target.value)}
              placeholder="e.g. Limited-time offers on selected products"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Button text">
              <Input
                value={form.buttonText || ""}
                onChange={(event) => onChange("buttonText", event.target.value)}
                placeholder="Shop now"
              />
            </Field>
            <Field label="Button link">
              <Input
                value={form.buttonLink || ""}
                onChange={(event) => onChange("buttonLink", event.target.value)}
                placeholder="/products"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Sort order">
              <Input
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(event) =>
                  onChange("sortOrder", Number(event.target.value))
                }
                placeholder="e.g. 1"
              />
            </Field>
            <Field label="Starts at">
              <Input
                type="datetime-local"
                value={form.startAt || ""}
                onChange={(event) =>
                  onChange("startAt", event.target.value || null)
                }
              />
            </Field>
            <Field label="Expires at">
              <Input
                type="datetime-local"
                value={form.expiryAt || ""}
                onChange={(event) =>
                  onChange("expiryAt", event.target.value || null)
                }
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => onChange("isActive", event.target.checked)}
              className="size-4 accent-primary"
            />
            Show this banner on the storefront
          </label>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="min-w-32">
              {saving && <Loader2 className="animate-spin" />}
              {saving
                ? "Saving..."
                : editing
                ? "Save changes"
                : "Create banner"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-secondary">{label}</span>
      {children}
    </label>
  );
}

function useObjectUrl(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  
  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);
  
  return url;
}

function toInputDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}
