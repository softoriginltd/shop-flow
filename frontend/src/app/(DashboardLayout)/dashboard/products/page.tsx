"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import BrandSelect from "@/components/ui/BrandSelect";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code2,
  Eye,
  Highlighter,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Minus,
  Pencil,
  Plus,
  Quote,
  Redo2,
  RefreshCw,
  Search,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  X,
} from "lucide-react";

import { toast } from "sonner";
import Swal from "sweetalert2";
import type { AxiosError } from "axios";
import Axios from "@/hooks/useAxios";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/common/Pagination";

import Image from "next/image";

/* =========================================================
   TYPES
========================================================= */

type Category = {
  id: string;
  name: string;
};

type Brand = {
  id: string;
  name: string;
};

type ImageItem = {
  id?: string;
  url: string;
  publicId?: string | null;
  altText?: string | null;
  isThumbnail: boolean;
  sortOrder: number;
};

type Variant = {
  title: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  stock?: number;
  attributes: Record<string, unknown>;
  imageUrl?: string | null;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;

  description: string | null;
  shortDescription: string | null;

  highlights: unknown | null;
  specifications: unknown | null;

  whatsInTheBox: string | null;

  warrantyType: string | null;
  warrantyPeriod: string | null;

  hasVariants: boolean;

  variants: (Variant & {
    id: string;
  })[];

  categoryId: string;
  brandId: string | null;

  price: number;
  salePrice: number | null;
  costPrice: number | null;

  discountType: "PERCENTAGE" | "FIXED" | null;
  discountValue: number | null;

  stock: number;
  lowStockThreshold: number;

  stockStatus:
    | "AVAILABLE"
    | "LOW_STOCK"
    | "OUT_OF_STOCK"
    | "COMING_SOON";

  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";

  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;

  isCustomizable: boolean;
  freeDelivery: boolean;

  customizationRequirements: string[] | null;

  options:
    | {
        key: string;
        label: string;
        values: string[];
        required?: boolean;
      }[]
    | null;

  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;

  category?: {
    name: string;
  } | null;

  brand?: {
    name: string;
  } | null;

  images: ImageItem[];
  thumbnail: ImageItem | null;
};

type Form = {
  name: string;
  slug: string;
  sku: string;

  description: string;
  shortDescription: string;

  highlights: string;
  specifications: string;

  whatsInTheBox: string;

  warrantyType: string;
  warrantyPeriod: string;

  hasVariants: boolean;
  variants: string;

  categoryId: string;
  brandId: string;

  price: string;
  salePrice: string;
  costPrice: string;

  discountType: "PERCENTAGE" | "FIXED" | "";
  discountValue: string;

  stock: string;
  lowStockThreshold: string;

  stockStatus:
    | "AVAILABLE"
    | "LOW_STOCK"
    | "OUT_OF_STOCK"
    | "COMING_SOON";

  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";

  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;

  isCustomizable: boolean;
  freeDelivery: boolean;

  customizationRequirements: string;

  optionLabel: string;
  optionValues: string;

  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
};

type ProductListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPage: number;
};

/* =========================================================
   CONSTANTS
========================================================= */

const empty: Form = {
  name: "",
  slug: "",
  sku: "",

  description: "",
  shortDescription: "",

  highlights: "",
  specifications: "",

  whatsInTheBox: "",

  warrantyType: "",
  warrantyPeriod: "",

  hasVariants: false,
  variants: "[]",

  categoryId: "",
  brandId: "",

  price: "",
  salePrice: "",
  costPrice: "",

  discountType: "",
  discountValue: "",

  stock: "0",
  lowStockThreshold: "3",

  stockStatus: "AVAILABLE",
  status: "DRAFT",

  isFeatured: false,
  isTrending: false,
  isNewArrival: false,

  isCustomizable: false,
  freeDelivery: false,

  customizationRequirements: "",

  optionLabel: "ফ্রেমের সাইজ",
  optionValues: "",

  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
};

const formatProductValue = (value: unknown) => {
  if (value === null || typeof value === "undefined" || value === "") {
    return "—";
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return JSON.stringify(value, null, 2) ?? "—";
};

const formatProductText = (value: unknown) =>
  formatProductValue(value).replace(/\\r\\n|\\n|\\r/g, "\n");

const PAGE_SIZE = 15;

const STOCK_LABELS: Record<Product["stockStatus"], string> = {
  AVAILABLE: "Available",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
  COMING_SOON: "Coming soon",
};

/* =========================================================
   API HELPERS
========================================================= */

const data = (x: unknown) => {
  const p = x as {
    data?: {
      items?: unknown;
    } | unknown;
    items?: unknown;
  };

  return (
    p?.data &&
    typeof p.data === "object" &&
    "items" in p.data
      ? (p.data as { items?: unknown }).items
      : (p?.items ?? p?.data ?? [])
  ) as unknown;
};

const meta = (x: unknown) => {
  const p = x as {
    data?: {
      meta?: unknown;
    } | unknown;
    meta?: unknown;
  };

  return (
    p?.data &&
    typeof p.data === "object" &&
    "meta" in p.data
      ? (p.data as { meta?: unknown }).meta
      : p?.meta
  ) as ProductListMeta | undefined;
};

const msg = (e: unknown) =>
  (e as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Request failed";

/* =========================================================
   DESCRIPTION HTML SANITIZER
========================================================= */

const sanitizeDescriptionHtml = (html: string): string => {
  if (typeof window === "undefined") {
    return "";
  }

  const container = document.createElement("div");
  container.innerHTML = html || "";

  // execCommand("fontSize") emits legacy <font size="…"> elements in
  // several browsers. Convert those to styles that the sanitizer preserves.
  const legacyFontSizes: Record<string, string> = {
    "1": "12px",
    "2": "14px",
    "3": "16px",
    "4": "18px",
    "5": "24px",
    "6": "32px",
    "7": "48px",
  };
  container.querySelectorAll("font").forEach((font) => {
    const span = document.createElement("span");
    const size = font.getAttribute("size");
    const safeSize = size ? legacyFontSizes[size] : undefined;
    if (safeSize) span.style.fontSize = safeSize;
    while (font.firstChild) span.appendChild(font.firstChild);
    font.replaceWith(span);
  });

  const allowedTags = new Set([
    "P",
    "BR",
    "H2",
    "H3",
    "H4",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "S",
    "UL",
    "OL",
    "LI",
    "BLOCKQUOTE",
    "A",
    "SPAN",
    "DIV",
    "HR",
    "IMG",
  ]);

  const allowedAttributes = new Set([
    "href",
    "target",
    "rel",
    "style",
    "src",
    "alt",
    "title",
  ]);

  const dangerousTags = [
    "SCRIPT",
    "STYLE",
    "IFRAME",
    "OBJECT",
    "EMBED",
    "FORM",
    "INPUT",
    "BUTTON",
    "TEXTAREA",
    "SELECT",
    "OPTION",
    "SVG",
    "MATH",
    "META",
    "LINK",
  ];

  dangerousTags.forEach((tag) => {
    container.querySelectorAll(tag).forEach((node) => node.remove());
  });

  container.querySelectorAll("*").forEach((element) => {
    if (!allowedTags.has(element.tagName)) {
      const parent = element.parentNode;

      if (parent) {
        while (element.firstChild) {
          parent.insertBefore(element.firstChild, element);
        }

        parent.removeChild(element);
      }

      return;
    }

    [...element.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value;

      if (!allowedAttributes.has(name)) {
        element.removeAttribute(attribute.name);
        return;
      }

      if (name.startsWith("on")) {
        element.removeAttribute(attribute.name);
        return;
      }

      if (name === "href") {
        const safe =
          /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(value);

        if (!safe) {
          element.removeAttribute(attribute.name);
          return;
        }

        element.setAttribute("rel", "noopener noreferrer");
        element.setAttribute("target", "_blank");
      }

      if (name === "src") {
        const safe =
          /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif);)/i.test(
            value,
          );

        if (!safe) {
          element.removeAttribute(attribute.name);
        }
      }

      if (name === "style") {
        const safeStyle = value
          .split(";")
          .map((rule) => rule.trim())
          .filter(Boolean)
          .filter((rule) => {
            const lower = rule.toLowerCase();

            return (
              lower.startsWith("color:") ||
              lower.startsWith("background-color:") ||
              lower.startsWith("text-align:") ||
              lower.startsWith("font-size:") ||
              lower.startsWith("font-weight:") ||
              lower.startsWith("font-style:") ||
              lower.startsWith("text-decoration:")
            );
          })
          .join("; ");

        if (safeStyle) {
          element.setAttribute("style", safeStyle);
        } else {
          element.removeAttribute("style");
        }
      }
    });
  });

  return container.innerHTML.trim();
};

/* =========================================================
   LOCAL IMAGE PREVIEW
========================================================= */

function NewImagePreview({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const src = useMemo(() => URL.createObjectURL(file), [file]);

  useEffect(() => {
    return () => URL.revokeObjectURL(src);
  }, [src]);

  return (
    <div className="group relative overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="relative aspect-square overflow-hidden bg-muted/40">
        <img
          src={src}
          alt={file.name}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
        <p className="min-w-0 truncate text-xs font-medium text-secondary">
          {file.name}
        </p>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${file.name}`}
          className="shrink-0 cursor-pointer rounded-full p-1 text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN PRODUCTS PAGE
========================================================= */

export default function ProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [stock, setStock] = useState("ALL");

  const [currentPage, setCurrentPage] = useState(1);

  const [listMeta, setListMeta] =
    useState<ProductListMeta>({
      total: 0,
      page: 1,
      limit: PAGE_SIZE,
      totalPage: 1,
    });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [stockSavingId, setStockSavingId] =
    useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [view, setView] = useState<Product | null>(null);

  const [form, setForm] = useState<Form>(empty);

  const [files, setFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] =
    useState<ImageItem[]>([]);

  /* =========================================================
     LOAD PRODUCTS
  ========================================================= */

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const query = new URLSearchParams({
        page: String(currentPage),
        limit: String(PAGE_SIZE),
      });

      if (q.trim()) {
        query.set("search", q.trim());
      }

      if (status !== "ALL") {
        query.set("status", status);
      }

      if (stock !== "ALL") {
        query.set("stockStatus", stock);
      }

      const [p, c, b] = await Promise.all([
        Axios.get(`/products?${query.toString()}`, {
          withCredentials: true,
        }),

        Axios.get("/categories?limit=100", {
          withCredentials: true,
        }),

        Axios.get("/brands?limit=100", {
          withCredentials: true,
        }),
      ]);

      setItems(data(p.data) as Product[]);

      const nextMeta = meta(p.data);

      if (nextMeta) {
        setListMeta(nextMeta);

        const safeTotalPage = Math.max(
          nextMeta.totalPage,
          1,
        );

        if (currentPage > safeTotalPage) {
          setCurrentPage(safeTotalPage);
        }
      }

      setCategories(data(c.data) as Category[]);
      setBrands(data(b.data) as Brand[]);
    } catch (e) {
      toast.error(msg(e));
    } finally {
      setLoading(false);
    }
  }, [currentPage, q, status, stock]);

  useEffect(() => {
    void load();
  }, [load]);

  const shown = items;

  /* =========================================================
     FORM HELPER
  ========================================================= */

  const set = (
    key: keyof Form,
    value: string | boolean,
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  /* =========================================================
     OPEN CREATE / EDIT
  ========================================================= */

  const start = async (product?: Product) => {
    setEditing(product || null);

    setForm(
      product
        ? {
            name: product.name,
            slug: product.slug,
            sku: product.sku,

            description: product.description || "",
            shortDescription:
              product.shortDescription || "",

            highlights: Array.isArray(product.highlights)
              ? product.highlights.join("\n")
              : "",

            specifications:
              product.specifications &&
              typeof product.specifications === "object"
                ? JSON.stringify(
                    product.specifications,
                    null,
                    2,
                  )
                : "{}",

            whatsInTheBox:
              product.whatsInTheBox || "",

            warrantyType:
              product.warrantyType || "",

            warrantyPeriod:
              product.warrantyPeriod || "",

            hasVariants:
              product.hasVariants ||
              Boolean(product.variants?.length),

            variants: JSON.stringify(
              (product.variants || []).map(
                ({
                  title,
                  sku,
                  price,
                  salePrice,
                  stock,
                  attributes,
                  imageUrl,
                }) => ({
                  title,
                  sku,
                  price,
                  salePrice,
                  stock,
                  attributes,
                  imageUrl,
                }),
              ),
              null,
              2,
            ),

            categoryId: product.categoryId,
            brandId: product.brandId || "",

            price: String(product.price),

            salePrice:
              product.salePrice === null
                ? ""
                : String(product.salePrice),

            costPrice:
              product.costPrice === null
                ? ""
                : String(product.costPrice),

            discountType:
              product.discountType || "",

            discountValue:
              product.discountValue === null
                ? ""
                : String(product.discountValue),

            stock: String(product.stock),

            lowStockThreshold: String(
              product.lowStockThreshold,
            ),

            stockStatus: product.stockStatus,

            status: [
              "DRAFT",
              "PUBLISHED",
              "ARCHIVED",
            ].includes(product.status)
              ? product.status
              : "DRAFT",

            isFeatured: product.isFeatured,
            isTrending: product.isTrending,
            isNewArrival: product.isNewArrival,

            isCustomizable:
              product.isCustomizable ?? false,
            freeDelivery: product.freeDelivery ?? false,

            customizationRequirements:
              (product.customizationRequirements || []).join(
                "\n",
              ),

            optionLabel:
              product.options?.[0]?.label ||
              "ফ্রেমের সাইজ",

            optionValues:
              (
                product.options?.[0]?.values || []
              ).join(", "),

            metaTitle: product.metaTitle || "",
            metaDescription:
              product.metaDescription || "",
            metaKeywords:
              product.metaKeywords || "",
          }
        : { ...empty },
    );

    setExistingImages(product?.images || []);
    setFiles([]);
    setView(null);
    setOpen(true);

    if (
      product &&
      (!product.images ||
        product.images.length === 0)
    ) {
      try {
        const response = await Axios.get(
          `/product-images?productId=${product.id}&limit=100`,
          {
            withCredentials: true,
          },
        );

        setExistingImages(
          data(response.data) as ImageItem[],
        );
      } catch {
        // Optional gallery lookup.
      }
    }
  };

  /* =========================================================
     IMAGE UPLOAD
  ========================================================= */

  const upload = async (file: File) => {
    const body = new FormData();

    body.append("file", file);

    const response = await Axios.post(
      "/media/upload",
      body,
      {
        withCredentials: true,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );

    return (response.data?.data ??
      response.data) as {
      url: string;
      publicId?: string | null;
    };
  };

  const removeImage = (image: ImageItem) => {
    setExistingImages((current) =>
      current.filter(
        (item) =>
          item.id !== image.id &&
          item.url !== image.url,
      ),
    );
  };

  const makeThumbnail = (image: ImageItem) => {
    setExistingImages((current) =>
      current.map((item) => ({
        ...item,
        isThumbnail:
          item.url === image.url,
      })),
    );
  };

  /* =========================================================
     SAVE PRODUCT
  ========================================================= */

  const save = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!form.categoryId) {
      toast.error("Category is required");
      return;
    }

    if (!form.name.trim() || !form.sku.trim()) {
      toast.error(
        "Name and Product Code are required",
      );
      return;
    }

    if (!form.price) {
      toast.error("Price is required");
      return;
    }

    setSaving(true);

    try {
      /* ---------------------------
         UPLOAD NEW IMAGES
      --------------------------- */

      const uploaded = await Promise.all(
        files.map(upload),
      );

      const images: ImageItem[] = [
        ...existingImages,

        ...uploaded.map((item, index) => ({
          url: item.url,
          publicId: item.publicId || null,
          altText: form.name,
          isThumbnail:
            existingImages.length === 0 &&
            index === 0,
          sortOrder:
            existingImages.length + index,
        })),
      ];

      if (
        images.length &&
        !images.some(
          (image) => image.isThumbnail,
        )
      ) {
        images[0] = {
          ...images[0],
          isThumbnail: true,
        };
      }

      /* ---------------------------
         CUSTOMIZATION
      --------------------------- */

      const requirements =
        form.customizationRequirements
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean);

      /* ---------------------------
         OPTIONS
      --------------------------- */

      const optionValues = form.optionValues
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const options =
        optionValues.length > 0
          ? [
              {
                key: "frame_size",
                label:
                  form.optionLabel.trim() ||
                  "ফ্রেমের সাইজ",
                values: optionValues,
                required: true,
              },
            ]
          : [];

      /* ---------------------------
         JSON VALIDATION
      --------------------------- */

      let variants: Variant[];
      let specifications: unknown;

      try {
        variants = JSON.parse(
          form.variants || "[]",
        ) as Variant[];

        specifications = JSON.parse(
          form.specifications || "{}",
        );

        if (!Array.isArray(variants)) {
          throw new Error(
            "Variants must be a JSON array",
          );
        }

        if (
          !specifications ||
          typeof specifications !==
            "object" ||
          Array.isArray(specifications)
        ) {
          throw new Error(
            "Specifications must be a JSON object",
          );
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Check variant/specification JSON",
        );

        setSaving(false);
        return;
      }

      /* ---------------------------
         DESCRIPTION SANITIZE
      --------------------------- */

      const safeDescription =
        sanitizeDescriptionHtml(
          form.description,
        );

      /* ---------------------------
         PAYLOAD
      --------------------------- */

      const payload = {
        name: form.name.trim(),

        slug:
          form.slug.trim() ||
          form.sku.trim(),

        sku: form.sku.trim(),

        description: safeDescription,

        shortDescription:
          form.shortDescription.trim(),

        highlights: form.highlights
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),

        specifications,

        whatsInTheBox:
          form.whatsInTheBox.trim() || null,

        warrantyType:
          form.warrantyType.trim() || null,

        warrantyPeriod:
          form.warrantyPeriod.trim() || null,

        hasVariants: form.hasVariants,

        variants: form.hasVariants
          ? variants
          : [],

        categoryId: form.categoryId,

        brandId:
          form.brandId || null,

        price: Number(form.price),

        salePrice:
          form.salePrice === ""
            ? null
            : Number(form.salePrice),

        costPrice:
          form.costPrice === ""
            ? null
            : Number(form.costPrice),

        discountType:
          form.discountType || null,

        discountValue:
          form.discountValue === ""
            ? null
            : Number(form.discountValue),

        stock:
          Number(form.stock) || 0,

        lowStockThreshold:
          Number(form.lowStockThreshold) || 0,

        stockStatus: form.stockStatus,

        status:
          form.status || "DRAFT",

        isFeatured:
          form.isFeatured,

        isTrending:
          form.isTrending,

        isNewArrival:
          form.isNewArrival,

        isCustomizable:
          form.isCustomizable,

        freeDelivery:
          form.freeDelivery,

        customizationRequirements:
          requirements.length
            ? requirements
            : null,

        options:
          options.length
            ? options
            : null,

        metaTitle:
          form.metaTitle.trim(),

        metaDescription:
          form.metaDescription.trim(),

        metaKeywords:
          form.metaKeywords.trim(),

        images,

        tags: [],
      };

      if (editing) {
        await Axios.patch(
          `/products/${editing.id}`,
          payload,
          {
            withCredentials: true,
          },
        );
      } else {
        await Axios.post(
          "/products",
          payload,
          {
            withCredentials: true,
          },
        );
      }

      toast.success(
        editing
          ? "Product updated successfully"
          : "Product created successfully",
      );

      setOpen(false);

      await load();
    } catch (error) {
      toast.error(msg(error));
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     DELETE
  ========================================================= */

  const remove = async (
    product: Product,
  ) => {
    const result =
      await Swal.fire({
        title: "Are you sure?",
        text: `Delete “${product.name}”?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#e11d48",
        cancelButtonColor: "#6b7280",
        confirmButtonText:
          "Yes, delete it!",
      });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await Axios.delete(
        `/products/${product.id}`,
        {
          withCredentials: true,
        },
      );

      toast.success(
        "Product deleted or archived",
      );

      setView(null);

      await load();
    } catch (error) {
      toast.error(msg(error));
    }
  };

  /* =========================================================
     STOCK UPDATE
  ========================================================= */

  const updateStockStatus = async (
    product: Product,
    nextStockStatus:
      | "AVAILABLE"
      | "OUT_OF_STOCK",
  ) => {
    if (
      product.stockStatus ===
      nextStockStatus
    ) {
      return;
    }

    setStockSavingId(product.id);

    try {
      await Axios.patch(
        `/products/${product.id}`,
        {
          stockStatus:
            nextStockStatus,
        },
        {
          withCredentials: true,
        },
      );

      setItems((current) =>
        current.map((item) =>
          item.id === product.id
            ? {
                ...item,
                stockStatus:
                  nextStockStatus,
              }
            : item,
        ),
      );

      toast.success(
        `Stock status updated to ${
          STOCK_LABELS[nextStockStatus]
        }`,
      );
    } catch (error) {
      toast.error(msg(error));
    } finally {
      setStockSavingId(null);
    }
  };

  /* =========================================================
     PAGINATION INFO
  ========================================================= */

  const totalProducts =
    listMeta.total;

  const from =
    totalProducts === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1;

  /* =========================================================
     UI
  ========================================================= */

  return (
    <section className="mx-auto w-full max-w-[1600px] min-w-0 space-y-4 overflow-x-hidden p-3 sm:p-4 lg:p-5">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">
            Catalog management
          </p>

          <h1 className="mt-1 text-2xl font-semibold text-secondary">
            Products
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage pricing, inventory,
            visibility and product media.
          </p>
        </div>

        <Button
          onClick={() => void start()}
          className="gap-2 cursor-pointer"
        >
          <Plus className="size-4" />
          Add product
        </Button>
      </div>

      {/* STATS */}

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Total products"
          value={totalProducts}
        />

        <Stat
          label="Published"
          value={
            items.filter(
              (item) =>
                item.status ===
                "PUBLISHED",
            ).length
          }
          accent
        />

        <Stat
          label="Low / out of stock"
          value={
            items.filter(
              (item) =>
                item.stockStatus ===
                  "LOW_STOCK" ||
                item.stockStatus ===
                  "OUT_OF_STOCK",
            ).length
          }
        />
      </div>

      {/* PRODUCT TABLE */}

      <Card className="min-w-0 max-w-full border-0 shadow-lg">
        <CardContent className="p-0">
          {/* FILTER BAR */}

          <div className="flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex max-w-lg flex-1 items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2">
              <Search className="size-4 text-muted-foreground" />

              <input
                value={q}
                onChange={(event) => {
                  setQ(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search name, SKU or slug..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <BrandSelect
                value={status}
                onChange={(event) => {
                  setStatus(
                    event.target.value,
                  );
                  setCurrentPage(1);
                }}
                className="h-9 cursor-pointer rounded-lg border bg-white px-3 text-sm"
              >
                <option value="ALL">
                  ALL
                </option>
                <option value="DRAFT">
                  DRAFT
                </option>
                <option value="PUBLISHED">
                  PUBLISHED
                </option>
                <option value="ARCHIVED">
                  ARCHIVED
                </option>
              </BrandSelect>

              <BrandSelect
                value={stock}
                onChange={(event) => {
                  setStock(
                    event.target.value,
                  );
                  setCurrentPage(1);
                }}
                className="h-9 cursor-pointer rounded-lg border bg-white px-3 text-sm"
              >
                <option value="ALL">
                  ALL
                </option>
                <option value="AVAILABLE">
                  AVAILABLE
                </option>
                <option value="LOW_STOCK">
                  LOW_STOCK
                </option>
                <option value="OUT_OF_STOCK">
                  OUT_OF_STOCK
                </option>
                <option value="COMING_SOON">
                  COMING_SOON
                </option>
              </BrandSelect>

              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  void load()
                }
                className="cursor-pointer"
              >
                <RefreshCw
                  className={
                    loading
                      ? "animate-spin"
                      : ""
                  }
                />
              </Button>
            </div>
          </div>

          {/* TABLE */}

          <div className="min-w-0 max-w-full overflow-x-auto">
            <table className="w-full min-w-[1100px] table-fixed text-left text-sm">
              <colgroup>
                <col className="w-14" />
                <col className="w-[32%]" />
                <col className="w-[18%]" />
                <col className="w-[16%]" />
                <col className="w-[12%]" />
                <col className="w-[12%]" />
                <col className="w-[12%]" />
                <col className="w-35" />
              </colgroup>

              <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                <tr className="font-extrabold text-black">
                  {[
                    "#",
                    "Product",
                    "Product Code",
                    "Category",
                    "Price",
                    "Stock",
                    "Status",
                    "Actions",
                  ].map((item) => (
                    <th
                      key={item}
                      className="px-4 py-2.5 font-medium"
                    >
                      {item}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y">
                {/* LOADING */}

                {loading && (
                  <tr>
                    <td
                      colSpan={8}
                      className="p-12 text-center"
                    >
                      <Loader2 className="mx-auto animate-spin" />
                    </td>
                  </tr>
                )}

                {/* EMPTY */}

                {!loading &&
                  !shown.length && (
                    <tr>
                      <td
                        colSpan={8}
                        className="p-12 text-center text-muted-foreground"
                      >
                        No products found.
                      </td>
                    </tr>
                  )}

                {/* DATA */}

                {!loading &&
                  shown.map(
                    (
                      product,
                      index,
                    ) => (
                      <tr
                        key={
                          product.id
                        }
                        className="hover:bg-primary/3"
                      >
                        <td className="px-4 py-3 text-sm font-medium text-muted-foreground">
                          {from + index}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted/50 text-primary ring-1 ring-border/70">
                              {product.thumbnail ? (
                                <Image
                                  src={
                                    product
                                      .thumbnail
                                      .url
                                  }
                                  alt={
                                    product.name
                                  }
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
                              <p className="max-w-55 truncate whitespace-nowrap font-semibold text-secondary">
                                {
                                  product.name
                                }
                              </p>

                              <p className="max-w-xs truncate text-xs text-muted-foreground">
                                {
                                  product.shortDescription ||
                                  "No description"
                                }
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                          {product.sku}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-sm">
                          {product.category
                            ?.name ||
                            "—"}
                        </td>

                        <td className="px-4 py-3 text-sm font-medium">
                          ৳{" "}
                          {product.salePrice ??
                            product.price}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-secondary">
                              {product.hasVariants
                                ? (
                                    product.variants ||
                                    []
                                  ).reduce(
                                    (
                                      total,
                                      variant,
                                    ) =>
                                      total +
                                      Number(
                                        variant.stock ||
                                          0,
                                      ),
                                    0,
                                  )
                                : product.stock}
                            </span>

                            <BrandSelect
                              value={
                                product.stockStatus ===
                                "OUT_OF_STOCK"
                                  ? "OUT_OF_STOCK"
                                  : "AVAILABLE"
                              }
                              onChange={(
                                event,
                              ) =>
                                void updateStockStatus(
                                  product,
                                  event
                                    .target
                                    .value as
                                    | "AVAILABLE"
                                    | "OUT_OF_STOCK",
                                )
                              }
                              disabled={
                                stockSavingId ===
                                product.id
                              }
                              className={`h-8 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                                product.stockStatus ===
                                "OUT_OF_STOCK"
                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              <option value="AVAILABLE">
                                Available
                              </option>

                              <option value="OUT_OF_STOCK">
                                Out of Stock
                              </option>
                            </BrandSelect>

                            {stockSavingId ===
                              product.id && (
                              <Loader2 className="size-4 animate-spin text-muted-foreground" />
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              product.status ===
                              "PUBLISHED"
                                ? "bg-emerald-100 text-emerald-700"
                                : product.status ===
                                    "DRAFT"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {
                              product.status
                            }
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="cursor-pointer"
                              onClick={() =>
                                setView(
                                  product,
                                )
                              }
                              title="View"
                            >
                              <Eye />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="cursor-pointer"
                              onClick={() =>
                                void start(
                                  product,
                                )
                              }
                              title="Edit"
                            >
                              <Pencil />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="cursor-pointer text-destructive"
                              onClick={() =>
                                void remove(
                                  product,
                                )
                              }
                              title="Delete"
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={currentPage}
            totalPages={listMeta.totalPage || 1}
            total={totalProducts}
            disabled={loading}
            onPageChange={setCurrentPage}
          />
        </CardContent>
      </Card>

      {/* MODAL */}

      {(open || view) && (
        <Modal
          close={() => {
            setOpen(false);
            setView(null);
          }}
        >
          {/* =================================================
              VIEW PRODUCT
          ================================================= */}

          {view ? (
            <>
              <Top
                title={view.name}
                sub="Product details"
                close={() =>
                  setView(null)
                }
              />

              {view.images.length >
                0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {view.images.map(
                    (image) => (
                      <div
                        key={
                          image.id ||
                          image.url
                        }
                        className="relative aspect-square overflow-hidden rounded-xl bg-muted/40 ring-1 ring-border/70"
                      >
                        <Image
                          src={
                            image.url
                          }
                          alt={
                            image.altText ||
                            view.name
                          }
                          fill
                          sizes="112px"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ),
                  )}
                </div>
              )}

              <section className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["Product code", view.sku],
                    ["Slug", view.slug],
                    ["Category", view.category?.name],
                    ["Brand", view.brand?.name],
                    ["Status", view.status],
                    [
                      "Stock status",
                      view.stockStatus.replaceAll("_", " "),
                    ],
                    ["Price", `৳ ${view.price}`],
                    [
                      "Sale price",
                      view.salePrice === null
                        ? "—"
                        : `৳ ${view.salePrice}`,
                    ],
                    [
                      "Cost price",
                      view.costPrice === null
                        ? "—"
                        : `৳ ${view.costPrice}`,
                    ],
                    [
                      "Discount",
                      view.discountType && view.discountValue !== null
                        ? `${view.discountValue}${view.discountType === "PERCENTAGE" ? "%" : " ৳"} (${view.discountType.toLowerCase()})`
                        : "—",
                    ],
                    ["Stock", view.stock],
                    ["Low stock threshold", view.lowStockThreshold],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-lg border bg-muted/10 p-3 text-sm"
                    >
                      <p className="text-xs text-muted-foreground">
                        {label}
                      </p>
                      <p className="mt-1 break-words font-medium text-secondary">
                        {formatProductValue(value)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border bg-muted/20 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Short description
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-secondary">
                    {formatProductValue(view.shortDescription)}
                  </p>
                </div>

                <div className="rounded-xl border bg-muted/20 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Description
                  </p>

                  {view.description ? (
                    <div
                      className="min-w-0 max-w-none break-words text-sm leading-relaxed text-secondary [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_hr]:my-4 [&_hr]:border-border [&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_li]:my-1 [&_li]:pl-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:font-semibold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeDescriptionHtml(
                          view.description,
                        ),
                      }}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">—</p>
                  )}
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border p-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Highlights
                    </p>
                    {Array.isArray(view.highlights) &&
                    view.highlights.length > 0 ? (
                      <ul className="list-disc space-y-1 pl-5 text-sm text-secondary">
                        {view.highlights.map((highlight, index) => (
                          <li key={`${index}-${formatProductValue(highlight)}`}>
                            {formatProductValue(highlight)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="whitespace-pre-wrap text-sm text-secondary">
                        {formatProductValue(view.highlights)}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border p-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Specifications
                    </p>
                    {view.specifications &&
                    typeof view.specifications === "object" &&
                    !Array.isArray(view.specifications) ? (
                      Object.entries(view.specifications).length > 0 ? (
                        <dl className="space-y-2 text-sm">
                          {Object.entries(view.specifications).map(
                            ([key, value]) => (
                              <div
                                key={key}
                                className="grid grid-cols-2 gap-3 border-b pb-2 last:border-0 last:pb-0"
                              >
                                <dt className="font-medium text-secondary">
                                  {key}
                                </dt>
                                <dd className="whitespace-pre-wrap break-words text-muted-foreground">
                                  {formatProductValue(value)}
                                </dd>
                              </div>
                            ),
                          )}
                        </dl>
                      ) : (
                        <p className="text-sm text-secondary">—</p>
                      )
                    ) : (
                      <pre className="whitespace-pre-wrap break-words text-sm text-secondary">
                        {formatProductValue(view.specifications)}
                      </pre>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    What&apos;s in the box &amp; warranty
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        What&apos;s in the box
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-secondary">
                        {formatProductText(view.whatsInTheBox)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Warranty type
                      </p>
                      <p className="mt-1 text-sm text-secondary">
                        {formatProductValue(view.warrantyType)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Warranty period
                      </p>
                      <p className="mt-1 text-sm text-secondary">
                        {formatProductValue(view.warrantyPeriod)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Variants
                  </p>
                  <p className="mb-3 text-sm text-secondary">
                    {view.hasVariants ? "Variants enabled" : "No variants"}
                  </p>
                  {view.variants.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {view.variants.map((variant) => (
                        <div
                          key={variant.id}
                          className="rounded-lg bg-muted/20 p-3 text-sm"
                        >
                          <p className="font-semibold text-secondary">
                            {variant.title}
                          </p>
                          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                            <dt className="text-muted-foreground">SKU</dt>
                            <dd className="break-words text-secondary">
                              {variant.sku}
                            </dd>
                            <dt className="text-muted-foreground">Price</dt>
                            <dd className="text-secondary">
                              ৳ {variant.price}
                            </dd>
                            <dt className="text-muted-foreground">
                              Sale price
                            </dt>
                            <dd className="text-secondary">
                              {variant.salePrice === null ||
                              typeof variant.salePrice === "undefined"
                                ? "—"
                                : `৳ ${variant.salePrice}`}
                            </dd>
                            <dt className="text-muted-foreground">Stock</dt>
                            <dd className="text-secondary">
                              {formatProductValue(variant.stock)}
                            </dd>
                          </dl>
                          <pre className="mt-2 whitespace-pre-wrap break-words rounded bg-white p-2 text-xs text-muted-foreground">
                            {formatProductValue(variant.attributes)}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Customization &amp; options
                  </p>
                  <p className="text-sm text-secondary">
                    Customizable: {view.isCustomizable ? "Yes" : "No"}
                  </p>
                  {view.customizationRequirements?.length ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-secondary">
                      {view.customizationRequirements.map(
                        (requirement, index) => (
                          <li key={`${index}-${requirement}`}>
                            {requirement}
                          </li>
                        ),
                      )}
                    </ul>
                  ) : null}
                  {view.options?.length ? (
                    <div className="mt-3 space-y-2">
                      {view.options.map((option) => (
                        <div
                          key={option.key}
                          className="rounded-lg bg-muted/20 p-3 text-sm"
                        >
                          <p className="font-medium text-secondary">
                            {option.label}
                            {option.required ? " (required)" : ""}
                          </p>
                          <p className="mt-1 break-words text-muted-foreground">
                            {option.values.join(", ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {!view.customizationRequirements?.length &&
                    !view.options?.length && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        No customization requirements or options.
                      </p>
                    )}
                </div>

                <div className="rounded-xl border p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Visibility &amp; SEO
                  </p>
                  <div className="mb-3 flex flex-wrap gap-2 text-xs">
                    {[
                      ["Featured", view.isFeatured],
                      ["Trending", view.isTrending],
                      ["New arrival", view.isNewArrival],
                    ].map(([label, enabled]) => (
                      <span
                        key={String(label)}
                        className={`rounded-full px-2.5 py-1 font-medium ${
                          enabled
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {label}: {enabled ? "Yes" : "No"}
                      </span>
                    ))}
                  </div>
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ["Meta title", view.metaTitle],
                      ["Meta keywords", view.metaKeywords],
                      ["Meta description", view.metaDescription],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">
                          {label}
                        </dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words text-secondary">
                          {formatProductValue(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>

              <div className="mt-6 flex justify-end gap-2">
                <Button
                  variant="outline"
                  className="cursor-pointer"
                  onClick={() =>
                    void start(view)
                  }
                >
                  Edit
                </Button>

                <Button
                  variant="destructive"
                  className="cursor-pointer"
                  onClick={() =>
                    void remove(view)
                  }
                >
                  Delete
                </Button>
              </div>
            </>
          ) : (
            /* =================================================
               CREATE / EDIT PRODUCT
            ================================================= */

            <>
              <Top
                title={
                  editing
                    ? "Edit product"
                    : "Add product"
                }
                sub="Product setup"
                close={() =>
                  setOpen(false)
                }
              />

              <form
                onSubmit={save}
                className="mt-6 space-y-5"
              >
                {/* BASIC INFO */}

                <section className="rounded-2xl border bg-white p-4">
                  <div className="mb-4">
                    <h3 className="font-semibold text-secondary">
                      Basic information
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Basic product identity,
                      category and pricing.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Name *">
                      <Input
                        required
                        value={
                          form.name
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "name",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. Wireless Bluetooth Microphone"
                      />
                    </Field>

                    <Field label="Product Code *">
                      <Input
                        required
                        value={
                          form.sku
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "sku",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. MIC-BT-001"
                      />
                    </Field>

                    <Field label="Category *">
                      <BrandSelect
                        value={
                          form.categoryId
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "categoryId",
                            event.target
                              .value,
                          )
                        }
                        className="h-10 w-full cursor-pointer rounded-lg border bg-white px-3 text-sm"
                      >
                        <option value="">
                          Select category
                        </option>

                        {categories.map(
                          (item) => (
                            <option
                              key={
                                item.id
                              }
                              value={
                                item.id
                              }
                            >
                              {
                                item.name
                              }
                            </option>
                          ),
                        )}
                      </BrandSelect>
                    </Field>

                    <Field label="Brand">
                      <BrandSelect
                        value={
                          form.brandId
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "brandId",
                            event.target
                              .value,
                          )
                        }
                        className="h-10 w-full cursor-pointer rounded-lg border bg-white px-3 text-sm"
                      >
                        <option value="">
                          No brand
                        </option>

                        {brands.map(
                          (item) => (
                            <option
                              key={
                                item.id
                              }
                              value={
                                item.id
                              }
                            >
                              {
                                item.name
                              }
                            </option>
                          ),
                        )}
                      </BrandSelect>
                    </Field>

                    <Field label="Price *">
                      <Input
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          form.price
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "price",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. 2500"
                      />
                    </Field>

                    <Field label="Sale price">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          form.salePrice
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "salePrice",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. 2200"
                      />
                    </Field>

                    <Field label="Cost price">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          form.costPrice
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "costPrice",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. 1800"
                      />
                    </Field>

                    <Field label="Status">
                      <select
                        value={
                          form.status
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "status",
                            event.target
                              .value as Form["status"],
                          )
                        }
                        className="h-10 w-full cursor-pointer rounded-lg border border-border bg-white px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="DRAFT">
                          Draft
                        </option>

                        <option value="PUBLISHED">
                          Published
                        </option>

                        <option value="ARCHIVED">
                          Archived
                        </option>
                      </select>
                    </Field>

                    <Field label="Stock">
                      <Input
                        type="number"
                        min="0"
                        value={
                          form.stock
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "stock",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. 25"
                      />
                    </Field>

                    <Field label="Low stock threshold">
                      <Input
                        type="number"
                        min="0"
                        value={
                          form.lowStockThreshold
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "lowStockThreshold",
                            event.target
                              .value,
                          )
                        }
                        placeholder="e.g. 3"
                      />
                    </Field>
                  </div>
                </section>

                {/* IMAGES */}

                <Field label="Product images">
                  {existingImages.length >
                    0 && (
                    <div className="mb-4">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Current gallery (
                          {
                            existingImages.length
                          }
                          )
                        </p>

                        <span className="text-xs text-muted-foreground">
                          Choose a main
                          image
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {existingImages.map(
                          (image) => (
                            <div
                              key={
                                image.id ||
                                image.url
                              }
                              className="group relative overflow-hidden rounded-xl border border-border bg-card shadow-sm"
                            >
                              <div className="relative aspect-square overflow-hidden bg-muted/40">
                                <Image
                                  src={
                                    image.url
                                  }
                                  alt={
                                    image.altText ||
                                    form.name
                                  }
                                  fill
                                  sizes="96px"
                                  unoptimized
                                  className="object-cover"
                                />
                              </div>

                              <div className="flex items-center justify-between gap-1 px-2 py-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    makeThumbnail(
                                      image,
                                    )
                                  }
                                  className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-semibold ${
                                    image.isThumbnail
                                      ? "bg-primary text-white"
                                      : "bg-muted text-secondary hover:bg-primary/10"
                                  }`}
                                >
                                  {image.isThumbnail
                                    ? "Main image"
                                    : "Make main"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    removeImage(
                                      image,
                                    )
                                  }
                                  aria-label="Remove image"
                                  className="cursor-pointer rounded-md p-1 text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl border border-dashed border-primary/35 bg-primary/3 p-3 transition hover:border-primary/60 hover:bg-primary/6">
                    <input
                      id="product-image-upload"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      className="sr-only"
                      onChange={(
                        event,
                      ) => {
                        const selected =
                          Array.from(
                            event
                              .target
                              .files ||
                              [],
                          );

                        setFiles(
                          (
                            current,
                          ) => {
                            const merged =
                              [
                                ...current,
                                ...selected,
                              ];

                            return merged.filter(
                              (
                                file,
                                index,
                                list,
                              ) =>
                                list.findIndex(
                                  (
                                    candidate,
                                  ) =>
                                    candidate.name ===
                                      file.name &&
                                    candidate.size ===
                                      file.size &&
                                    candidate.lastModified ===
                                      file.lastModified,
                                ) ===
                                index,
                            );
                          },
                        );

                        event.currentTarget.value =
                          "";
                      }}
                    />

                    <label
                      htmlFor="product-image-upload"
                      className="flex cursor-pointer flex-col items-center justify-center rounded-xl px-4 py-6 text-center"
                    >
                      <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <ImagePlus className="size-5" />
                      </span>

                      <span className="text-sm font-semibold text-secondary">
                        Add product
                        images
                      </span>

                      <span className="mt-1 text-xs text-muted-foreground">
                        JPG, PNG,
                        WEBP, AVIF
                        or GIF
                      </span>

                      <span className="mt-3 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white shadow-sm">
                        Browse images
                      </span>
                    </label>
                  </div>

                  {files.length >
                    0 && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          New images (
                          {files.length}
                          )
                        </p>

                        <p className="text-xs text-muted-foreground">
                          Upload on
                          save
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {files.map(
                          (
                            file,
                            index,
                          ) => (
                            <NewImagePreview
                              key={`${file.name}-${file.lastModified}`}
                              file={
                                file
                              }
                              onRemove={() =>
                                setFiles(
                                  (
                                    current,
                                  ) =>
                                    current.filter(
                                      (
                                        _,
                                        itemIndex,
                                      ) =>
                                        itemIndex !==
                                        index,
                                    ),
                                )
                              }
                            />
                          ),
                        )}
                      </div>
                    </div>
                  )}
                </Field>

                {/* SHORT DESCRIPTION */}

                <Field label="Short description">
                  <textarea
                    rows={3}
                    value={
                      form.shortDescription
                    }
                    onChange={(event) =>
                      set(
                        "shortDescription",
                        event.target
                          .value,
                      )
                    }
                    placeholder="Clear sound, long battery life, and easy Type-C charging."
                    className="w-full rounded-lg border p-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </Field>

                {/* =================================================
                   PRODUCTION RICH DESCRIPTION EDITOR
                ================================================= */}

                <div className="block space-y-1.5">
                  <span className="text-xs font-medium text-secondary">
                    Description
                  </span>

                  <RichDescriptionEditor
                    value={
                      form.description
                    }
                    onChange={(value) =>
                      set(
                        "description",
                        value,
                      )
                    }
                  />
                </div>

                {/* PRODUCT DETAILS */}

                <section className="space-y-4 rounded-2xl border border-primary/15 bg-primary/[0.025] p-4">
                  <div>
                    <h3 className="font-semibold text-secondary">
                      Product details
                    </h3>

                    <p className="text-xs text-muted-foreground">
                      Highlights,
                      specifications
                      and
                      after-sales
                      information.
                    </p>
                  </div>

                  <Field label="Highlights (one item per line)">
                    <textarea
                      rows={4}
                      value={
                        form.highlights
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "highlights",
                          event.target
                            .value,
                        )
                      }
                      placeholder={`Bluetooth 5.3
Rechargeable battery
Type-C charging`}
                      className="w-full rounded-lg border p-3 text-sm"
                    />
                  </Field>

                  <Field label="Specifications (JSON object)">
                    <textarea
                      rows={6}
                      value={
                        form.specifications
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "specifications",
                          event.target
                            .value,
                        )
                      }
                      placeholder={`{
  "Bluetooth Version": "5.3",
  "Battery": "1200mAh"
}`}
                      className="w-full rounded-lg border p-3 font-mono text-xs"
                    />
                  </Field>

                  <Field label="What's in the box">
                    <textarea
                      rows={3}
                      value={
                        form.whatsInTheBox
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "whatsInTheBox",
                          event.target
                            .value,
                        )
                      }
                      placeholder="1 × Microphone, 1 × Receiver, 1 × Type-C cable, 1 × User manual"
                      className="w-full rounded-lg border p-3 text-sm"
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Warranty type">
                      <Input
                        value={
                          form.warrantyType
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "warrantyType",
                            event.target
                              .value,
                          )
                        }
                        placeholder="Brand warranty"
                      />
                    </Field>

                    <Field label="Warranty period">
                      <Input
                        value={
                          form.warrantyPeriod
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "warrantyPeriod",
                            event.target
                              .value,
                          )
                        }
                        placeholder="3 months"
                      />
                    </Field>
                  </div>
                </section>

                {/* VARIANTS */}

                <section className="space-y-3 rounded-2xl border border-secondary/10 p-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-secondary">
                    <input
                      type="checkbox"
                      checked={
                        form.hasVariants
                      }
                      onChange={(event) =>
                        set(
                          "hasVariants",
                          event.target
                            .checked,
                        )
                      }
                    />

                    This product has
                    purchasable
                    variants
                  </label>

                  {form.hasVariants && (
                    <Field label="Variants (JSON array)">
                      <textarea
                        rows={9}
                        value={
                          form.variants
                        }
                        onChange={(
                          event,
                        ) =>
                          set(
                            "variants",
                            event.target
                              .value,
                          )
                        }
                        placeholder={`[
  {
    "title": "Black",
    "sku": "MIC-BLK",
    "price": 1200,
    "stock": 5,
    "attributes": {
      "color": "Black"
    }
  }
]`}
                        className="w-full rounded-lg border p-3 font-mono text-xs"
                      />

                      <p className="mt-1 text-xs text-muted-foreground">
                        Each entry needs
                        title, unique
                        SKU, price and
                        attributes.
                      </p>
                    </Field>
                  )}
                </section>

                {/* DISCOUNT + SEO */}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Discount type">
                    <BrandSelect
                      value={
                        form.discountType
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "discountType",
                          event.target
                            .value,
                        )
                      }
                      className="h-10 w-full cursor-pointer rounded-lg border bg-white px-3 text-sm"
                    >
                      <option value="">
                        No discount
                      </option>

                      <option value="PERCENTAGE">
                        Percentage
                      </option>

                      <option value="FIXED">
                        Fixed
                      </option>
                    </BrandSelect>
                  </Field>

                  <Field label="Discount value">
                    <Input
                      type="number"
                      min="0"
                      value={
                        form.discountValue
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "discountValue",
                          event.target
                            .value,
                        )
                      }
                      placeholder="10 or 300"
                    />
                  </Field>

                  <Field label="Meta title">
                    <Input
                      value={
                        form.metaTitle
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "metaTitle",
                          event.target
                            .value,
                        )
                      }
                      placeholder="Wireless Bluetooth Microphone"
                    />
                  </Field>

                  <Field label="Meta keywords">
                    <Input
                      value={
                        form.metaKeywords
                      }
                      onChange={(
                        event,
                      ) =>
                        set(
                          "metaKeywords",
                          event.target
                            .value,
                        )
                      }
                      placeholder="microphone, wireless, bluetooth"
                    />
                  </Field>
                </div>

                <Field label="Meta description">
                  <textarea
                    rows={3}
                    value={
                      form.metaDescription
                    }
                    onChange={(event) =>
                      set(
                        "metaDescription",
                        event.target
                          .value,
                      )
                    }
                    placeholder="Shop this compact wireless microphone with clear audio and fast delivery."
                    className="w-full rounded-lg border p-3 text-sm"
                  />
                </Field>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={form.freeDelivery}
                      onChange={(event) => set("freeDelivery", event.target.checked)}
                      className="mt-1 size-4 accent-emerald-700"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-emerald-900">এই পণ্যে ফ্রি ডেলিভারি চালু করুন</span>
                      <span className="mt-1 block text-xs leading-5 text-emerald-800/80">Settings-এ ফ্রি ডেলিভারি campaign চালু এবং “নির্বাচিত পণ্য” সেট থাকলে এই পণ্যটি সারা বাংলাদেশে ফ্রি ডেলিভারির জন্য eligible হবে।</span>
                    </span>
                  </label>
                </div>

                {/* CUSTOMIZATION */}

                <div className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/50 p-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-primary">
                    <input
                      type="checkbox"
                      checked={
                        form.isCustomizable
                      }
                      onChange={(event) =>
                        set(
                          "isCustomizable",
                          event.target
                            .checked,
                        )
                      }
                    />

                    Customizable
                    product
                    (কাস্টমাইজড)
                  </label>

                  {form.isCustomizable && (
                    <>
                      <Field label="ডিজাইনের জন্য প্রয়োজন (প্রতি লাইনে একটি)">
                        <textarea
                          rows={4}
                          value={
                            form.customizationRequirements
                          }
                          onChange={(
                            event,
                          ) =>
                            set(
                              "customizationRequirements",
                              event.target
                                .value,
                            )
                          }
                          placeholder={`১০টি ছবি
জন্মতারিখ
নাম
Birthday Wish`}
                          className="w-full rounded-lg border p-3 text-sm"
                        />
                      </Field>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Option label">
                          <Input
                            value={
                              form.optionLabel
                            }
                            onChange={(
                              event,
                            ) =>
                              set(
                                "optionLabel",
                                event.target
                                  .value,
                              )
                            }
                            placeholder="Frame size"
                          />
                        </Field>

                        <Field label="Option values">
                          <Input
                            value={
                              form.optionValues
                            }
                            onChange={(
                              event,
                            ) =>
                              set(
                                "optionValues",
                                event.target
                                  .value,
                              )
                            }
                            placeholder={`8" × 12", 12" × 16"`}
                          />
                        </Field>
                      </div>
                    </>
                  )}
                </div>

                {/* FLAGS */}

                <div className="flex flex-wrap gap-5 rounded-xl border bg-muted/10 p-4 text-sm">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        form.isFeatured
                      }
                      onChange={(event) =>
                        set(
                          "isFeatured",
                          event.target
                            .checked,
                        )
                      }
                    />
                    Featured
                  </label>

                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        form.isTrending
                      }
                      onChange={(event) =>
                        set(
                          "isTrending",
                          event.target
                            .checked,
                        )
                      }
                    />
                    Trending
                  </label>

                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        form.isNewArrival
                      }
                      onChange={(event) =>
                        set(
                          "isNewArrival",
                          event.target
                            .checked,
                        )
                      }
                    />
                    New arrival
                  </label>
                </div>

                {/* ACTIONS */}

                <div className="sticky bottom-0 z-20 flex justify-end gap-2 border-t bg-white/95 py-4 backdrop-blur">
                  <Button
                    type="button"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() =>
                      setOpen(false)
                    }
                    disabled={saving}
                  >
                    Cancel
                  </Button>

                  <Button
                    disabled={saving}
                    className="cursor-pointer"
                  >
                    {saving && (
                      <Loader2 className="animate-spin" />
                    )}

                    {editing
                      ? "Save changes"
                      : "Create product"}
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

/* =========================================================
   STAT
========================================================= */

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
        <p className="text-sm text-muted-foreground">
          {label}
        </p>

        <p
          className={`mt-2 text-2xl font-semibold ${
            accent
              ? "text-primary"
              : "text-secondary"
          }`}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   MODAL HEADER
========================================================= */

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
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm text-primary">
          {sub}
        </p>

        <h2 className="mt-1 truncate text-2xl font-semibold text-secondary">
          {title}
        </h2>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="cursor-pointer"
        onClick={close}
        aria-label="Close"
      >
        <X />
      </Button>
    </div>
  );
}

/* =========================================================
   MODAL
========================================================= */

function Modal({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  useEffect(() => {
    const handleEscape = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        close();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    return () =>
      document.removeEventListener(
        "keydown",
        handleEscape,
      );
  }, [close]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/40 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          close();
        }
      }}
    >
      <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        {children}
      </div>
    </div>
  );
}

/* =========================================================
   PRODUCTION RICH DESCRIPTION EDITOR
========================================================= */

function RichDescriptionEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const editorRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  const colorInputRef =
    useRef<HTMLInputElement | null>(
      null,
    );

  const highlightInputRef =
    useRef<HTMLInputElement | null>(
      null,
    );

  const savedRangeRef =
    useRef<Range | null>(null);

  const lastEditorValueRef =
    useRef<string | null>(null);

  const [isFullscreen, setIsFullscreen] =
    useState(false);

  const [showPreview, setShowPreview] =
    useState(false);

  const [wordCount, setWordCount] =
    useState(0);

  const [charCount, setCharCount] =
    useState(0);

  /* =========================================================
     COUNT TEXT
  ========================================================= */

  const updateCounts = useCallback(() => {
    const editor =
      editorRef.current;

    if (!editor) {
      return;
    }

    const text =
      editor.innerText || "";

    const cleanText =
      text.trim();

    setCharCount(
      cleanText.length,
    );

    setWordCount(
      cleanText
        ? cleanText
            .split(/\s+/)
            .filter(Boolean)
            .length
        : 0,
    );
  }, []);

  /* =========================================================
     INITIAL / EXTERNAL VALUE & HYDRATION FIX
  ========================================================= */

  useEffect(() => {
    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    const safeValue = sanitizeDescriptionHtml(value || "");

    if (safeValue === lastEditorValueRef.current) {
      return;
    }

    lastEditorValueRef.current = safeValue;

    if (editor.innerHTML !== safeValue) {
      editor.innerHTML = safeValue;
      updateCounts();
    }
  }, [value, updateCounts]);

  /* =========================================================
     SAVE SELECTION
  ========================================================= */

  const saveSelection = () => {
    const selection =
      window.getSelection();

    if (
      !selection ||
      selection.rangeCount === 0
    ) {
      return;
    }

    const range =
      selection.getRangeAt(0);

    if (
      editorRef.current?.contains(
        range.commonAncestorContainer,
      )
    ) {
      savedRangeRef.current =
        range.cloneRange();
    }
  };

  /* =========================================================
     RESTORE SELECTION
  ========================================================= */

  const restoreSelection = () => {
    const editor =
      editorRef.current;

    const range =
      savedRangeRef.current;

    if (!editor || !range) {
      editor?.focus();
      return;
    }

    const selection =
      window.getSelection();

    if (!selection) {
      return;
    }

    editor.focus();

    selection.removeAllRanges();
    selection.addRange(range);
  };

  /* =========================================================
     SYNC HTML
  ========================================================= */

  const syncValue = useCallback(() => {
    const editor =
      editorRef.current;

    if (!editor) {
      return;
    }

    const cleanHtml =
      sanitizeDescriptionHtml(
        editor.innerHTML,
      );

    lastEditorValueRef.current = cleanHtml;
    onChange(cleanHtml);
    updateCounts();
  }, [onChange, updateCounts]);

  /* =========================================================
     FOCUS
  ========================================================= */

  const focusEditor = () => {
    editorRef.current?.focus();
  };

  /* =========================================================
     COMMAND
  ========================================================= */

  const runCommand = (
    command: string,
    commandValue?: string,
  ) => {
    restoreSelection();
    focusEditor();

    try {
      document.execCommand(
        command,
        false,
        commandValue,
      );
    } catch {
      // Ignore unsupported browser command.
    }

    syncValue();
    saveSelection();
  };

  /* =========================================================
     BLOCK STYLE
  ========================================================= */

  const setBlock = (
    tag:
      | "p"
      | "h2"
      | "h3"
      | "h4"
      | "blockquote",
  ) => {
    runCommand(
      "formatBlock",
      `<${tag}>`,
    );
  };

  /* =========================================================
     ALIGNMENT
  ========================================================= */

  const setAlignment = (
    alignment:
      | "justifyLeft"
      | "justifyCenter"
      | "justifyRight"
      | "justifyFull",
  ) => {
    runCommand(alignment);
  };

  /* =========================================================
     LINK
  ========================================================= */

  const insertLink = () => {
    saveSelection();

    const url =
      window.prompt(
        "Enter link URL",
        "https://",
      );

    if (!url) {
      return;
    }

    const trimmedUrl =
      url.trim();

    const safeUrl =
      /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(
        trimmedUrl,
      )
        ? trimmedUrl
        : `https://${trimmedUrl}`;

    runCommand(
      "createLink",
      safeUrl,
    );
  };

  const removeLink = () => {
    runCommand("unlink");
  };

  /* =========================================================
     IMAGE BY URL
  ========================================================= */

  const insertImage = () => {
    saveSelection();

    const url =
      window.prompt(
        "Enter image URL",
        "https://",
      );

    if (!url) {
      return;
    }

    const trimmedUrl =
      url.trim();

    if (
      !/^https?:\/\//i.test(
        trimmedUrl,
      )
    ) {
      toast.error(
        "Please enter a valid image URL.",
      );
      return;
    }

    restoreSelection();
    focusEditor();

    try {
      document.execCommand(
        "insertImage",
        false,
        trimmedUrl,
      );
    } catch {
      toast.error(
        "Could not insert image.",
      );
    }

    syncValue();
    saveSelection();
  };

  /* =========================================================
     HORIZONTAL RULE
  ========================================================= */

  const insertHorizontalLine = () => {
    runCommand(
      "insertHorizontalRule",
    );
  };

  /* =========================================================
     COLOR
  ========================================================= */

  const handleColorChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    restoreSelection();
    focusEditor();

    try {
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand("foreColor", false, event.target.value);
    } catch {
      // Ignore unsupported browser command.
    }

    syncValue();
    saveSelection();
  };

  /* =========================================================
     HIGHLIGHT
  ========================================================= */

  const handleHighlightChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    restoreSelection();
    focusEditor();

    try {
      document.execCommand(
        "styleWithCSS",
        false,
        "true",
      );

      document.execCommand(
        "hiliteColor",
        false,
        event.target.value,
      );
    } catch {
      try {
        document.execCommand(
          "backColor",
          false,
          event.target.value,
        );
      } catch {
        // Ignore unsupported browser command.
      }
    }

    syncValue();
    saveSelection();
  };

  /* =========================================================
     FONT SIZE
  ========================================================= */

  const changeFontSize = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const value =
      event.target.value;

    if (!value) {
      return;
    }

    runCommand(
      "fontSize",
      value,
    );

    event.target.value = "";
  };

  /* =========================================================
     KEYBOARD SHORTCUTS
  ========================================================= */

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    const modifier =
      event.ctrlKey ||
      event.metaKey;

    if (!modifier) {
      return;
    }

    const key =
      event.key.toLowerCase();

    if (key === "b") {
      event.preventDefault();
      runCommand("bold");
      return;
    }

    if (key === "i") {
      event.preventDefault();
      runCommand("italic");
      return;
    }

    if (key === "u") {
      event.preventDefault();
      runCommand("underline");
      return;
    }

    if (key === "k") {
      event.preventDefault();
      insertLink();
      return;
    }

    if (key === "z") {
      event.preventDefault();

      if (event.shiftKey) {
        runCommand("redo");
      } else {
        runCommand("undo");
      }

      return;
    }

    if (key === "y") {
      event.preventDefault();
      runCommand("redo");
    }
  };

  /* =========================================================
     FULLSCREEN
  ========================================================= */

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }

    const handleEscape = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        setIsFullscreen(false);
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    document.body.style.overflow =
      "hidden";

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape,
      );

      document.body.style.overflow =
        "";
    };
  }, [isFullscreen]);

  /* =========================================================
     EDITOR CLASS
  ========================================================= */

  const editorClassName = `
    min-h-[360px]
    max-w-none
    overflow-y-auto
    bg-white
    p-5
    text-[15px]
    leading-7
    text-secondary
    outline-none
    focus-visible:ring-2
    focus-visible:ring-inset
    focus-visible:ring-primary/30

    empty:before:text-muted-foreground
    empty:before:content-[attr(data-placeholder)]

    [&_a]:font-medium
    [&_a]:text-primary
    [&_a]:underline

    [&_blockquote]:my-5
    [&_blockquote]:rounded-r-xl
    [&_blockquote]:border-l-4
    [&_blockquote]:border-primary/50
    [&_blockquote]:bg-primary/[0.04]
    [&_blockquote]:px-5
    [&_blockquote]:py-3
    [&_blockquote]:italic

    [&_h2]:mb-3
    [&_h2]:mt-6
    [&_h2]:text-2xl
    [&_h2]:font-bold
    [&_h2]:leading-tight

    [&_h3]:mb-2
    [&_h3]:mt-5
    [&_h3]:text-xl
    [&_h3]:font-semibold
    [&_h3]:leading-tight

    [&_h4]:mb-2
    [&_h4]:mt-4
    [&_h4]:text-lg
    [&_h4]:font-semibold

    [&_hr]:my-6
    [&_hr]:border-border

    [&_img]:my-5
    [&_img]:max-w-full
    [&_img]:rounded-xl
    [&_img]:shadow-sm

    [&_li]:ml-6
    [&_li]:my-1

    [&_ol]:my-4
    [&_ol]:list-decimal

    [&_p]:my-2

    [&_strong]:font-bold

    [&_ul]:my-4
    [&_ul]:list-disc
  `;

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-[100] flex flex-col bg-white"
          : "overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
      }
    >
      {/* TOOLBAR */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-2 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {/* UNDO / REDO */}

          <EditorToolButton
            label="Undo"
            icon={
              <Undo2 className="size-4" />
            }
            onClick={() =>
              runCommand("undo")
            }
          />

          <EditorToolButton
            label="Redo"
            icon={
              <Redo2 className="size-4" />
            }
            onClick={() =>
              runCommand("redo")
            }
          />

          <ToolbarDivider />

          {/* STYLE */}

          <select
            defaultValue="p"
            onChange={(event) => {
              const selected =
                event.target
                  .value;

              if (
                selected === "p" ||
                selected === "h2" ||
                selected === "h3" ||
                selected === "h4" ||
                selected ===
                  "blockquote"
              ) {
                setBlock(
                  selected,
                );
              }

              event.target.value =
                selected;
            }}
            className="h-8 cursor-pointer rounded-md border border-transparent bg-transparent px-2 text-xs font-medium text-secondary outline-none transition hover:border-border hover:bg-white focus:border-primary"
            aria-label="Text style"
          >
            <option value="p">
              Paragraph
            </option>

            <option value="h2">
              Heading 1
            </option>

            <option value="h3">
              Heading 2
            </option>

            <option value="h4">
              Heading 3
            </option>

            <option value="blockquote">
              Quote
            </option>
          </select>

          {/* FONT SIZE */}

          <select
            defaultValue=""
            onChange={
              changeFontSize
            }
            className="h-8 cursor-pointer rounded-md border border-transparent bg-transparent px-2 text-xs font-medium text-secondary outline-none transition hover:border-border hover:bg-white focus:border-primary"
            aria-label="Font size"
          >
            <option value="">
              Size
            </option>

            <option value="1">
              Small
            </option>

            <option value="3">
              Normal
            </option>

            <option value="4">
              Large
            </option>

            <option value="5">
              Extra Large
            </option>

            <option value="6">
              Huge
            </option>
          </select>

          <ToolbarDivider />

          {/* FORMATTING */}

          <EditorToolButton
            label="Bold"
            icon={
              <Bold className="size-4" />
            }
            onClick={() =>
              runCommand("bold")
            }
          />

          <EditorToolButton
            label="Italic"
            icon={
              <Italic className="size-4" />
            }
            onClick={() =>
              runCommand("italic")
            }
          />

          <EditorToolButton
            label="Underline"
            icon={
              <Underline className="size-4" />
            }
            onClick={() =>
              runCommand(
                "underline",
              )
            }
          />

          <EditorToolButton
            label="Strikethrough"
            icon={
              <Strikethrough className="size-4" />
            }
            onClick={() =>
              runCommand(
                "strikeThrough",
              )
            }
          />

          <ToolbarDivider />

          {/* TEXT COLOR */}

          <div className="relative">
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                saveSelection();
              }}
              onClick={() => colorInputRef.current?.click()}
              title="Text color"
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-secondary transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="relative flex size-4 items-center justify-center">
                <span className="absolute bottom-0 h-1 w-4 rounded-full bg-primary" />
                <span className="text-[11px] font-bold">A</span>
              </span>
              Color
            </button>
            <input
              ref={colorInputRef}
              type="color"
              defaultValue="#453985"
              aria-label="Choose text color"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              onChange={handleColorChange}
            />
          </div>

          {/* HIGHLIGHT */}

          <div className="relative">
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                saveSelection();
              }}
              onClick={() => highlightInputRef.current?.click()}
              title="Highlight"
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-secondary transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Highlighter className="size-4" />
              Highlight
            </button>
            <input
              ref={highlightInputRef}
              type="color"
              defaultValue="#fff3a3"
              aria-label="Choose highlight color"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              onChange={handleHighlightChange}
            />
          </div>

          <ToolbarDivider />

          {/* LISTS */}

          <EditorToolButton
            label="Bullet list"
            icon={
              <List className="size-4" />
            }
            onClick={() =>
              runCommand(
                "insertUnorderedList",
              )
            }
          />

          <EditorToolButton
            label="Numbered list"
            icon={
              <ListOrdered className="size-4" />
            }
            onClick={() =>
              runCommand(
                "insertOrderedList",
              )
            }
          />

          <EditorToolButton
            label="Checklist"
            icon={
              <CheckSquare className="size-4" />
            }
            onClick={() =>
              runCommand(
                "insertUnorderedList",
              )
            }
          />

          <ToolbarDivider />

          {/* ALIGNMENT */}

          <EditorToolButton
            label="Align left"
            icon={
              <AlignLeft className="size-4" />
            }
            onClick={() =>
              setAlignment(
                "justifyLeft",
              )
            }
          />

          <EditorToolButton
            label="Align center"
            icon={
              <AlignCenter className="size-4" />
            }
            onClick={() =>
              setAlignment(
                "justifyCenter",
              )
            }
          />

          <EditorToolButton
            label="Align right"
            icon={
              <AlignRight className="size-4" />
            }
            onClick={() =>
              setAlignment(
                "justifyRight",
              )
            }
          />

          <EditorToolButton
            label="Justify"
            icon={
              <AlignJustify className="size-4" />
            }
            onClick={() =>
              setAlignment(
                "justifyFull",
              )
            }
          />

          <ToolbarDivider />

          {/* LINK */}

          <EditorToolButton
            label="Insert link"
            icon={
              <LinkIcon className="size-4" />
            }
            onClick={
              insertLink
            }
          />

          <EditorToolButton
            label="Remove link"
            icon={
              <LinkIcon className="size-4 opacity-50" />
            }
            onClick={
              removeLink
            }
          />

          {/* IMAGE */}

          <EditorToolButton
            label="Insert image by URL"
            icon={
              <ImagePlus className="size-4" />
            }
            onClick={
              insertImage
            }
          />

          {/* HR */}

          <EditorToolButton
            label="Horizontal line"
            icon={
              <Minus className="size-4" />
            }
            onClick={
              insertHorizontalLine
            }
          />

          <ToolbarDivider />

          {/* CLEAR */}

          <EditorToolButton
            label="Clear formatting"
            icon={
              <Code2 className="size-4" />
            }
            onClick={() =>
              runCommand(
                "removeFormat",
              )
            }
          />
        </div>

        {/* RIGHT SIDE */}

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setShowPreview(
                (current) =>
                  !current,
              )
            }
            className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition ${
              showPreview
                ? "bg-primary text-white"
                : "text-secondary hover:bg-white"
            }`}
          >
            <Eye className="size-4" />

            {showPreview
              ? "Edit"
              : "Preview"}
          </button>

          <button
            type="button"
            onClick={() =>
              setIsFullscreen(
                (current) =>
                  !current,
              )
            }
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-secondary transition hover:bg-white"
          >
            <Maximize2 className="size-4" />

            {isFullscreen
              ? "Exit"
              : "Fullscreen"}
          </button>
        </div>
      </div>

      {/* EDITOR / PREVIEW */}

      {showPreview && (
        <div
          className={`${editorClassName} ${
            isFullscreen
              ? "flex-1"
              : ""
          }`}
          dangerouslySetInnerHTML={{
            __html:
              sanitizeDescriptionHtml(
                value || "",
              ),
          }}
        />
      )}

      <div
        ref={editorRef}
        hidden={showPreview}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Product description"
        data-placeholder="Write your product description here..."
        onInput={syncValue}
        onBlur={() => {
          syncValue();
          saveSelection();
        }}
        onKeyDown={
          handleKeyDown
        }
        onKeyUp={
          saveSelection
        }
        onMouseUp={
          saveSelection
        }
        className={`${editorClassName} ${
          isFullscreen
            ? "flex-1"
            : ""
        }`}
      />

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-3">
          <span>
            {wordCount} words
          </span>

          <span>
            {charCount} characters
          </span>
        </div>

        <div className="hidden sm:block">
          Rich text editor • HTML
          content • Preview supported
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   EDITOR TOOL BUTTON
========================================================= */

function EditorToolButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex size-8 cursor-pointer items-center justify-center rounded-md text-secondary/70 transition hover:bg-white hover:text-secondary hover:shadow-sm"
    >
      {icon}
    </button>
  );
}

/* =========================================================
   TOOLBAR DIVIDER
========================================================= */

function ToolbarDivider() {
  return (
    <span className="mx-1 h-5 w-px bg-border" />
  );
}

/* =========================================================
   FORM FIELD
========================================================= */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-secondary">
        {label}
      </span>

      {children}
    </label>
  );
}
