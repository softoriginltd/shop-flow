export type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type StockStatus =
  | "AVAILABLE"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "COMING_SOON";

export type DiscountType = "PERCENTAGE" | "FIXED";

export type ProductOption = {
  key: string;
  label: string;
  values: string[];
  required?: boolean;
};

export type ProductSortBy =
  | "newest"
  | "oldest"
  | "price_low"
  | "price_high"
  | "name_asc"
  | "name_desc";

export type ProductImagePayload = {
  url: string;
  publicId?: string;
  altText?: string;
  isThumbnail?: boolean;
  sortOrder?: number;
};

export type ProductVariantPayload = {
  title: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  stock?: number;
  attributes: Record<string, unknown>;
  imageUrl?: string | null;
};

export type ProductVariantItem = ProductVariantPayload & {
  id: string;
  salePrice: number | null;
  stock: number;
  imageUrl: string | null;
};

export type ProductImageItem = {
  id: string;
  url: string;
  publicId: string | null;
  altText: string | null;
  isThumbnail: boolean;
  sortOrder: number;
};

export type ProductTagItem = {
  id: string;
  name: string;
  slug: string;
};

export type ProductSummary = {
  id: string;
  name: string;
  slug: string;
};

export type CatalogSummary = ProductSummary & {
  image?: string | null;
  logo?: string | null;
};

export type ProductItem = {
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
  categoryId: string;
  brandId: string | null;
  price: number;
  salePrice: number | null;
  costPrice: number | null;
  discountType: DiscountType | null;
  discountValue: number | null;
  discountStartAt: Date | null;
  discountEndAt: Date | null;
  stock: number;
  hasVariants: boolean;
  lowStockThreshold: number;
  stockStatus: StockStatus;
  status: ProductStatus;
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  viewCount: number;
  isCustomizable: boolean;
  freeDelivery: boolean;
  customizationRequirements: string[] | null;
  options: ProductOption[] | null;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  createdAt: Date;
  updatedAt: Date;
  category: CatalogSummary;
  brand: CatalogSummary | null;
  images: ProductImageItem[];
  variants: ProductVariantItem[];
  thumbnail: ProductImageItem | null;
  tags: ProductTagItem[];
};

export type ProductListFilters = {
  search?: string;
  categoryId?: string;
  brandId?: string;
  tag?: string;
  status?: ProductStatus;
  stockStatus?: StockStatus;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: ProductSortBy;
  page?: number;
  limit?: number;
};

export type ProductListResponse = {
  items: ProductItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPage: number;
  };
};

export type CreateProductPayload = {
  name: string;
  slug?: string;
  sku: string;
  description?: string;
  shortDescription?: string;
  highlights?: unknown;
  specifications?: unknown;
  whatsInTheBox?: string | null;
  warrantyType?: string | null;
  warrantyPeriod?: string | null;
  categoryId: string;
  brandId?: string | null;
  price: number;
  salePrice?: number | null;
  costPrice?: number | null;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountStartAt?: string | Date | null;
  discountEndAt?: string | Date | null;
  stock?: number;
  hasVariants?: boolean;
  lowStockThreshold?: number;
  stockStatus?: StockStatus;
  status?: ProductStatus;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  isCustomizable?: boolean;
  freeDelivery?: boolean;
  customizationRequirements?: string[] | null;
  options?: ProductOption[] | null;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  images?: ProductImagePayload[];
  variants?: ProductVariantPayload[];
  tags?: string[];
};

export type UpdateProductPayload = Partial<CreateProductPayload>;
