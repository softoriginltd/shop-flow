import { prisma } from "../../lib/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../utility/AppError";
import slugify from "../../utility/slugify";
import type {
  CreateProductPayload,
  ProductImagePayload,
  ProductItem,
  ProductListFilters,
  ProductSortBy,
  ProductStatus,
  StockStatus,
  UpdateProductPayload,
} from "./product.interface";

export const productInclude: Prisma.ProductInclude = {
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
    },
  },
  brand: {
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
    },
  },
  images: {
    orderBy: [{ isThumbnail: "desc" }, { sortOrder: "asc" }],
  },
  variants: { orderBy: { createdAt: "asc" } },
  tags: {
    include: {
      tag: true,
    },
  },
};

type ProductRecord = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  shortDescription: string | null;
  categoryId: string;
  brandId: string | null;
  price: unknown;
  salePrice: unknown | null;
  costPrice: unknown | null;
  discountType: string | null;
  discountValue: unknown | null;
  discountStartAt: Date | null;
  discountEndAt: Date | null;
  stock: number;
  lowStockThreshold: number;
  stockStatus: StockStatus;
  status: ProductStatus;
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  viewCount: number;
  isCustomizable: boolean;
  freeDelivery: boolean;
  customizationRequirements: unknown;
  options: unknown;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  createdAt: Date;
  updatedAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
    image: string | null;
  };
  brand: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  } | null;
  images: {
    id: string;
    url: string;
    publicId: string | null;
    altText: string | null;
    isThumbnail: boolean;
    sortOrder: number;
  }[];
  tags: {
    tag: {
      id: string;
      name: string;
      slug: string;
    };
  }[];
};

const productStatuses: ProductStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];
const stockStatuses: StockStatus[] = [
  "AVAILABLE",
  "LOW_STOCK",
  "OUT_OF_STOCK",
  "COMING_SOON",
];
const discountTypes = ["PERCENTAGE", "FIXED"] as const;
const sortValues: ProductSortBy[] = [
  "newest",
  "oldest",
  "price_low",
  "price_high",
  "name_asc",
  "name_desc",
];

export const getQueryValue = (value: unknown) => {
  if (Array.isArray(value)) {
    const firstValue = value[0];
    return typeof firstValue === "string" ? firstValue : undefined;
  }

  return typeof value === "string" ? value : undefined;
};

export const parseProductStatus = (
  value: unknown,
): ProductStatus | undefined => {
  const status = getQueryValue(value)?.toUpperCase() as
    | ProductStatus
    | undefined;
  return status && productStatuses.includes(status) ? status : undefined;
};

export const normalizeProductStatus = (value: unknown): ProductStatus | undefined => {
  if (value === null || typeof value === "undefined") return undefined;
  if (typeof value !== "string") throw new AppError(400, "Invalid product status");
  const normalized = value.trim().toUpperCase();
  if (!normalized) return undefined;
  if (!productStatuses.includes(normalized as ProductStatus)) {
    throw new AppError(400, "Invalid product status. Use DRAFT, PUBLISHED, or ARCHIVED.");
  }
  return normalized as ProductStatus;
};

export const parseStockStatus = (value: unknown): StockStatus | undefined => {
  const status = getQueryValue(value)?.toUpperCase() as StockStatus | undefined;
  return status && stockStatuses.includes(status) ? status : undefined;
};

export const parseBoolean = (value: unknown): boolean | undefined => {
  const normalized = getQueryValue(value)?.toLowerCase();
  if (normalized === "true") {
    return true;
  }

  if (normalized === "false") {
    return false;
  }

  return undefined;
};

export const parseNumber = (value: unknown): number | undefined => {
  const parsed = Number(getQueryValue(value));
  return Number.isFinite(parsed) ? parsed : undefined;
};

export const parseSortBy = (value: unknown): ProductSortBy | undefined => {
  const sortBy = getQueryValue(value) as ProductSortBy | undefined;
  return sortBy && sortValues.includes(sortBy) ? sortBy : undefined;
};

export const parseDateValue = (value: unknown) => {
  if (value === null || typeof value === "undefined" || value === "") {
    return null;
  }

  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "Invalid date provided");
  }

  return date;
};

export const calculateStockStatus = (
  stock: number,
  lowStockThreshold: number,
  requestedStatus?: StockStatus,
): StockStatus => {
  if (requestedStatus) {
    return requestedStatus;
  }

  if (stock <= 0) {
    return "OUT_OF_STOCK";
  }

  if (stock <= lowStockThreshold) {
    return "LOW_STOCK";
  }

  return "AVAILABLE";
};

export const buildProductWhereClause = (filters: ProductListFilters) => {
  const where: Record<string, unknown> = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.brandId) {
    where.brandId = filters.brandId;
  }

  if (filters.stockStatus) {
    where.stockStatus = filters.stockStatus;
  }

  if (typeof filters.isFeatured !== "undefined") {
    where.isFeatured = filters.isFeatured;
  }

  if (typeof filters.isTrending !== "undefined") {
    where.isTrending = filters.isTrending;
  }

  if (typeof filters.isNewArrival !== "undefined") {
    where.isNewArrival = filters.isNewArrival;
  }

  if (filters.tag) {
    where.tags = {
      some: {
        tag: {
          slug: slugify(filters.tag),
        },
      },
    };
  }

  if (
    typeof filters.minPrice !== "undefined" ||
    typeof filters.maxPrice !== "undefined"
  ) {
    where.price = {
      ...(typeof filters.minPrice !== "undefined"
        ? { gte: filters.minPrice }
        : {}),
      ...(typeof filters.maxPrice !== "undefined"
        ? { lte: filters.maxPrice }
        : {}),
    };
  }

  if (filters.search?.trim()) {
    const search = filters.search.trim();
    where.OR = [
      { name: { contains: search } },
      { slug: { contains: search } },
      { sku: { contains: search } },
      { description: { contains: search } },
      { shortDescription: { contains: search } },
    ];
  }

  return where;
};

export const buildProductOrderBy = (
  sortBy?: ProductSortBy,
): Prisma.ProductOrderByWithRelationInput[] => {
  switch (sortBy) {
    case "oldest":
      return [{ createdAt: "asc" }];
    case "price_low":
      return [{ price: "asc" }];
    case "price_high":
      return [{ price: "desc" }];
    case "name_asc":
      return [{ name: "asc" }];
    case "name_desc":
      return [{ name: "desc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }];
  }
};

export const buildPagination = (filters: ProductListFilters) => {
  const page = Math.max(Number(filters.page || 1), 1);
  const limit = Math.min(Math.max(Number(filters.limit || 10), 1), 100);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

export const normalizeProductImages = (images?: ProductImagePayload[]) => {
  if (!Array.isArray(images)) {
    return [];
  }

  const normalized = images
    .map((image, index) => ({
      url: image.url?.trim(),
      publicId: image.publicId?.trim() || null,
      altText: image.altText?.trim() || null,
      isThumbnail: Boolean(image.isThumbnail),
      sortOrder: Number.isFinite(image.sortOrder)
        ? Number(image.sortOrder)
        : index,
    }))
    .filter((image) => Boolean(image.url));

  if (normalized.length > 0 && !normalized.some((image) => image.isThumbnail)) {
    normalized[0] = { ...normalized[0]!, isThumbnail: true };
  }

  return normalized;
};

export const normalizeTagNames = (tags?: string[]) => {
  if (!Array.isArray(tags)) {
    return [];
  }

  return Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean)));
};

export const mapProduct = (product: any): ProductItem => {
  const images = product.images.map(
    (image: ProductRecord["images"][number]) => ({
      id: image.id,
      url: image.url,
      publicId: image.publicId,
      altText: image.altText,
      isThumbnail: image.isThumbnail,
      sortOrder: image.sortOrder,
    }),
  );

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    description: product.description,
    shortDescription: product.shortDescription,
    highlights: product.highlights ?? null,
    specifications: product.specifications ?? null,
    whatsInTheBox: product.whatsInTheBox,
    warrantyType: product.warrantyType,
    warrantyPeriod: product.warrantyPeriod,
    categoryId: product.categoryId,
    brandId: product.brandId,
    price: Number(product.price),
    salePrice: product.salePrice === null ? null : Number(product.salePrice),
    costPrice: product.costPrice === null ? null : Number(product.costPrice),
    discountType: product.discountType as ProductItem["discountType"],
    discountValue:
      product.discountValue === null ? null : Number(product.discountValue),
    discountStartAt: product.discountStartAt,
    discountEndAt: product.discountEndAt,
    stock: product.stock,
    hasVariants: product.hasVariants,
    lowStockThreshold: product.lowStockThreshold,
    stockStatus: product.stockStatus,
    status: product.status,
    isFeatured: product.isFeatured,
    isTrending: product.isTrending,
    isNewArrival: product.isNewArrival,
    viewCount: product.viewCount,
    isCustomizable: Boolean(product.isCustomizable),
    freeDelivery: Boolean(product.freeDelivery),
    customizationRequirements: Array.isArray(product.customizationRequirements)
      ? (product.customizationRequirements as string[])
      : null,
    options: Array.isArray(product.options)
      ? (product.options as ProductItem["options"])
      : null,
    metaTitle: product.metaTitle,
    metaDescription: product.metaDescription,
    metaKeywords: product.metaKeywords,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    category: product.category,
    brand: product.brand,
    images,
    variants: (product.variants || []).map((variant: any) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      price: Number(variant.price),
      salePrice: variant.salePrice === null ? null : Number(variant.salePrice),
      stock: variant.stock,
      attributes: variant.attributes,
      imageUrl: variant.imageUrl,
    })),
    thumbnail:
      images.find(
        (image: ProductRecord["images"][number]) => image.isThumbnail,
      ) ||
      images[0] ||
      null,
    tags: product.tags.map(({ tag }: ProductRecord["tags"][number]) => tag),
  };
};

export const generateUniqueProductSlug = async (
  baseValue: string,
  excludeId?: string,
) => {
  try {
    const baseSlug = slugify(baseValue);

    if (!baseSlug) {
      throw new AppError(400, "Product name is required");
    }

    let candidate = baseSlug;
    let suffix = 2;

    while (true) {
      const existing = await prisma.product.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });

      if (!existing || existing.id === excludeId) {
        return candidate;
      }

      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
  } catch (error) {
    throw error;
  }
};

export const ensureProductCategoryExists = async (categoryId: string) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new AppError(404, "Category not found");
    }
  } catch (error) {
    throw error;
  }
};

export const ensureProductBrandExists = async (brandId?: string | null) => {
  try {
    if (!brandId) {
      return;
    }

    const brand = await prisma.brand.findUnique({
      where: { id: brandId },
      select: { id: true },
    });

    if (!brand) {
      throw new AppError(404, "Brand not found");
    }
  } catch (error) {
    throw error;
  }
};

export const ensureProductSkuIsUnique = async (
  sku: string,
  excludeId?: string,
) => {
  try {
    const existing = await prisma.product.findUnique({
      where: { sku },
      select: { id: true },
    });

    if (existing && existing.id !== excludeId) {
      throw new AppError(409, "Product SKU already exists");
    }
  } catch (error) {
    throw error;
  }
};

export const syncProductImages = async (
  tx: any,
  productId: string,
  images?: CreateProductPayload["images"],
) => {
  try {
    if (typeof images === "undefined") {
      return;
    }

    await tx.productImage.deleteMany({
      where: { productId },
    });

    const normalizedImages = normalizeProductImages(images);
    if (normalizedImages.length > 0) {
      await tx.productImage.createMany({
        data: normalizedImages.map((image) => ({
          productId,
          ...image,
        })),
      });
    }
  } catch (error) {
    throw error;
  }
};

export const syncProductTags = async (
  tx: any,
  productId: string,
  tags?: string[],
) => {
  try {
    if (typeof tags === "undefined") {
      return;
    }

    await tx.productTag.deleteMany({
      where: { productId },
    });

    const tagNames = normalizeTagNames(tags);

    for (const tagName of tagNames) {
      const tag = await tx.tag.upsert({
        where: { slug: slugify(tagName) },
        update: { name: tagName },
        create: {
          name: tagName,
          slug: slugify(tagName),
        },
      });

      await tx.productTag.create({
        data: {
          productId,
          tagId: tag.id,
        },
      });
    }
  } catch (error) {
    throw error;
  }
};

export const validateProductPayload = (
  payload: CreateProductPayload | UpdateProductPayload,
  isUpdate = false,
) => {
  normalizeProductStatus(payload.status);
  const name = payload.name?.trim();
  const sku = payload.sku?.trim();
  const price = Number(payload.price);

  if (!isUpdate && !name) {
    throw new AppError(400, "Product name is required");
  }

  if (!isUpdate && !sku) {
    throw new AppError(400, "Product SKU is required");
  }

  if (!isUpdate && !payload.categoryId) {
    throw new AppError(400, "Product category is required");
  }

  if (
    (!isUpdate || typeof payload.price !== "undefined") &&
    (!Number.isFinite(price) || price < 0)
  ) {
    throw new AppError(400, "Valid product price is required");
  }

  if (payload.discountType && !discountTypes.includes(payload.discountType)) {
    throw new AppError(400, "Invalid discount type");
  }

  if (payload.stockStatus && !stockStatuses.includes(payload.stockStatus)) {
    throw new AppError(400, "Invalid stock status");
  }

  if (typeof payload.hasVariants !== "undefined" && typeof payload.hasVariants !== "boolean") {
    throw new AppError(400, "hasVariants must be a boolean");
  }

  if (typeof payload.variants !== "undefined") {
    if (!Array.isArray(payload.variants)) {
      throw new AppError(400, "Variants must be an array");
    }
    const skus = new Set<string>();
    for (const variant of payload.variants) {
      if (!variant.title?.trim() || !variant.sku?.trim()) {
        throw new AppError(400, "Each variant requires a title and SKU");
      }
      if (!Number.isFinite(Number(variant.price)) || Number(variant.price) < 0) {
        throw new AppError(400, "Each variant requires a valid price");
      }
      if (variant.salePrice != null && (!Number.isFinite(Number(variant.salePrice)) || Number(variant.salePrice) < 0)) {
        throw new AppError(400, "Variant sale price must be a non-negative number");
      }
      if (variant.stock != null && (!Number.isInteger(Number(variant.stock)) || Number(variant.stock) < 0)) {
        throw new AppError(400, "Variant stock must be a non-negative integer");
      }
      if (!variant.attributes || typeof variant.attributes !== "object" || Array.isArray(variant.attributes)) {
        throw new AppError(400, "Variant attributes must be an object");
      }
      const variantSku = variant.sku.trim();
      if (skus.has(variantSku)) throw new AppError(400, "Variant SKUs must be unique");
      skus.add(variantSku);
    }
    if (payload.variants.length > 0 && payload.hasVariants === false) {
      throw new AppError(400, "Products with variants must set hasVariants to true");
    }
  }
};
