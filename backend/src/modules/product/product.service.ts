import { prisma } from "../../lib/prisma";
import { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../utility/AppError";
import { DashboardRealtimeService } from "../../realtime/dashboard";
import { deleteFromCloudinary } from "../../utility/cloudinary";
import {
  buildPagination,
  buildProductOrderBy,
  buildProductWhereClause,
  calculateStockStatus,
  ensureProductBrandExists,
  ensureProductCategoryExists,
  ensureProductSkuIsUnique,
  generateUniqueProductSlug,
  mapProduct,
  normalizeProductStatus,
  normalizeProductImages,
  parseDateValue,
  productInclude,
  syncProductImages,
  syncProductTags,
  validateProductPayload,
} from "./product.validation";
import { responseMessages } from "../../utility/responseMessages";
import type {
  CreateProductPayload,
  ProductListFilters,
  ProductListResponse,
  UpdateProductPayload,
} from "./product.interface";

const productViewWindowMs = 5000;
const recentProductViews = new Map<string, number>();

const shouldCountProductView = (slug: string, viewerKey?: string) => {
  const key = `${slug}:${viewerKey || "anonymous"}`;
  const now = Date.now();
  const lastSeenAt = recentProductViews.get(key);

  if (lastSeenAt && now - lastSeenAt < productViewWindowMs) {
    return false;
  }

  recentProductViews.set(key, now);

  if (recentProductViews.size > 1000) {
    recentProductViews.forEach((seenAt, viewKey) => {
      if (now - seenAt > productViewWindowMs) {
        recentProductViews.delete(viewKey);
      }
    });
  }

  return true;
};

const deleteCloudinaryProductImages = async (publicIds: string[]) => {
  try {
    const uniquePublicIds = Array.from(
      new Set(publicIds.map((publicId) => publicId.trim()).filter(Boolean)),
    );

    for (const publicId of uniquePublicIds) {
      await deleteFromCloudinary(publicId, "image");
    }
  } catch (error) {
    throw error;
  }
};

const getProductWithRelations = async (id: string) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: productInclude,
    });

    if (!product) {
      throw new AppError(404, responseMessages.common.notFound);
    }

    return mapProduct(product);
  } catch (error) {
    throw error;
  }
};

const createProduct = async (
  payload: CreateProductPayload,
  userId?: string,
) => {
  try {
    validateProductPayload(payload);

    const name = payload.name.trim();
    const sku = payload.sku.trim();
    const stock = Number.isFinite(payload.stock) ? Number(payload.stock) : 0;
    const lowStockThreshold = Number.isFinite(payload.lowStockThreshold)
      ? Number(payload.lowStockThreshold)
      : 3;
    const stockStatus = calculateStockStatus(
      stock,
      lowStockThreshold,
      payload.stockStatus,
    );
    const slug = await generateUniqueProductSlug(payload.slug?.trim() || name);

    await ensureProductCategoryExists(payload.categoryId);
    await ensureProductBrandExists(payload.brandId);
    await ensureProductSkuIsUnique(sku);
    if (payload.variants?.length) {
      const variantSkus = payload.variants.map((variant) => variant.sku.trim());
      const conflicts = await prisma.productVariant.findMany({
        where: { sku: { in: variantSkus } },
        select: { sku: true },
      });
      if (conflicts.length) throw new AppError(409, `Variant SKU already exists: ${conflicts[0]!.sku}`);
    }

    const product = await prisma.$transaction(async (tx) => {
      const createdProduct = await tx.product.create({
        data: {
          name,
          slug,
          sku,
          description: payload.description?.trim() || null,
          shortDescription: payload.shortDescription?.trim() || null,
          ...(payload.highlights != null ? { highlights: payload.highlights as Prisma.InputJsonValue } : {}),
          ...(payload.specifications != null ? { specifications: payload.specifications as Prisma.InputJsonValue } : {}),
          whatsInTheBox: payload.whatsInTheBox?.trim() || null,
          warrantyType: payload.warrantyType?.trim() || null,
          warrantyPeriod: payload.warrantyPeriod?.trim() || null,
          categoryId: payload.categoryId,
          brandId: payload.brandId || null,
          price: payload.price,
          salePrice: payload.salePrice ?? null,
          costPrice: payload.costPrice ?? null,
          discountType: payload.discountType ?? null,
          discountValue: payload.discountValue ?? null,
          discountStartAt: parseDateValue(payload.discountStartAt),
          discountEndAt: parseDateValue(payload.discountEndAt),
          stock,
          hasVariants: payload.hasVariants ?? Boolean(payload.variants?.length),
          lowStockThreshold,
          stockStatus,
          status: normalizeProductStatus(payload.status) ?? "DRAFT",
          isFeatured: Boolean(payload.isFeatured),
          isTrending: Boolean(payload.isTrending),
          isNewArrival: Boolean(payload.isNewArrival),
          isCustomizable: Boolean(payload.isCustomizable),
          freeDelivery: Boolean(payload.freeDelivery),
          ...(typeof payload.customizationRequirements !== "undefined"
            ? { customizationRequirements: payload.customizationRequirements === null ? Prisma.DbNull : payload.customizationRequirements as Prisma.InputJsonValue }
            : {}),
          ...(typeof payload.options !== "undefined"
            ? { options: payload.options === null ? Prisma.DbNull : payload.options as Prisma.InputJsonValue }
            : {}),
          metaTitle: payload.metaTitle?.trim() || null,
          metaDescription: payload.metaDescription?.trim() || null,
          metaKeywords: payload.metaKeywords?.trim() || null,
          createdById: userId || null,
          updatedById: userId || null,
        },
      });

      await tx.inventory.create({
        data: {
          productId: createdProduct.id,
          quantity: stock,
          lowStockThreshold,
        },
      });

      if (stock > 0) {
        await tx.inventoryLog.create({
          data: {
            productId: createdProduct.id,
            productName: createdProduct.name,
            type: "INCREASE",
            quantity: stock,
            note: "Initial product stock",
            createdById: userId || null,
          },
        });
      }

      await syncProductImages(tx, createdProduct.id, payload.images);
      await syncProductTags(tx, createdProduct.id, payload.tags);
      if (payload.variants?.length) {
        await tx.productVariant.createMany({
          data: payload.variants.map((variant) => ({
            productId: createdProduct.id,
            title: variant.title.trim(),
            sku: variant.sku.trim(),
            price: variant.price,
            salePrice: variant.salePrice ?? null,
            stock: variant.stock ?? 0,
            attributes: variant.attributes as Prisma.InputJsonValue,
            imageUrl: variant.imageUrl?.trim() || null,
          })),
        });
      }

      return tx.product.findUnique({
        where: { id: createdProduct.id },
        include: productInclude,
      });
    });

    if (!product) {
      throw new AppError(500, responseMessages.common.serverError);
    }

    return mapProduct(product);
  } catch (error) {
    throw error;
  }
};

const getProducts = async (
  filters: ProductListFilters = {},
): Promise<ProductListResponse> => {
  try {
    const where = buildProductWhereClause(filters);
    const { page, limit, skip } = buildPagination(filters);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: buildProductOrderBy(filters.sortBy),
        skip,
        take: limit,
        include: productInclude,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      items: products.map((product) => mapProduct(product)),
      meta: {
        total,
        page,
        limit,
        totalPage: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    throw error;
  }
};

const getProductById = async (id: string) => {
  try {
    return getProductWithRelations(id);
  } catch (error) {
    throw error;
  }
};

const getProductBySlug = async (slug: string, viewerKey?: string) => {
  try {
    const shouldIncrementView = shouldCountProductView(slug, viewerKey);
    const product = shouldIncrementView
      ? await prisma.product.update({
          where: { slug },
          data: {
            viewCount: {
              increment: 1,
            },
          },
          include: productInclude,
        })
      : await prisma.product.findUnique({
          where: { slug },
          include: productInclude,
        });

    if (!product) {
      throw new AppError(404, responseMessages.common.notFound);
    }

    if (shouldIncrementView) {
      void DashboardRealtimeService.broadcastDashboardChanged();
    }

    return mapProduct(product);
  } catch (error) {
    throw error;
  }
};

const updateProduct = async (
  id: string,
  payload: UpdateProductPayload,
  userId?: string,
) => {
  try {
    validateProductPayload(payload, true);
    const status = normalizeProductStatus(payload.status);

    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        stock: true,
        lowStockThreshold: true,
      },
    });

    if (!existingProduct) {
      throw new AppError(404, responseMessages.common.notFound);
    }

    if (payload.categoryId) {
      await ensureProductCategoryExists(payload.categoryId);
    }

    if (typeof payload.brandId !== "undefined") {
      await ensureProductBrandExists(payload.brandId);
    }

    if (payload.hasVariants === false && typeof payload.variants === "undefined") {
      const variantCount = await prisma.productVariant.count({ where: { productId: id } });
      if (variantCount) throw new AppError(400, "Remove product variants before disabling hasVariants");
    }

    if (payload.variants?.length) {
      const variantSkus = payload.variants.map((variant) => variant.sku.trim());
      const conflicts = await prisma.productVariant.findMany({
        where: { sku: { in: variantSkus }, productId: { not: id } },
        select: { sku: true },
      });
      if (conflicts.length) throw new AppError(409, `Variant SKU already exists: ${conflicts[0]!.sku}`);
    }

    const nextSku = payload.sku?.trim();
    if (nextSku) {
      await ensureProductSkuIsUnique(nextSku, id);
    }

    const nextName = payload.name?.trim();
    const nextSlugSource =
      payload.slug?.trim() || nextName || existingProduct.slug;
    const slug = await generateUniqueProductSlug(nextSlugSource, id);
    const stock =
      typeof payload.stock !== "undefined"
        ? Number(payload.stock)
        : existingProduct.stock;
    const lowStockThreshold =
      typeof payload.lowStockThreshold !== "undefined"
        ? Number(payload.lowStockThreshold)
        : existingProduct.lowStockThreshold;
    const stockStatus = calculateStockStatus(
      stock,
      lowStockThreshold,
      payload.stockStatus,
    );
    const replacedImagePublicIds =
      typeof payload.images === "undefined"
        ? []
        : await prisma.productImage.findMany({
            where: { productId: id },
            select: { publicId: true },
          });
    const nextImagePublicIds = new Set(
      normalizeProductImages(payload.images)
        .map((image) => image.publicId)
        .filter(Boolean),
    );

    const product = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...(nextName ? { name: nextName } : {}),
          slug,
          ...(nextSku ? { sku: nextSku } : {}),
          ...(typeof payload.description !== "undefined"
            ? { description: payload.description?.trim() || null }
            : {}),
          ...(typeof payload.shortDescription !== "undefined"
            ? { shortDescription: payload.shortDescription?.trim() || null }
            : {}),
          ...(typeof payload.highlights !== "undefined"
            ? { highlights: payload.highlights === null ? Prisma.DbNull : payload.highlights as Prisma.InputJsonValue }
            : {}),
          ...(typeof payload.specifications !== "undefined"
            ? { specifications: payload.specifications === null ? Prisma.DbNull : payload.specifications as Prisma.InputJsonValue }
            : {}),
          ...(typeof payload.whatsInTheBox !== "undefined"
            ? { whatsInTheBox: payload.whatsInTheBox?.trim() || null }
            : {}),
          ...(typeof payload.warrantyType !== "undefined"
            ? { warrantyType: payload.warrantyType?.trim() || null }
            : {}),
          ...(typeof payload.warrantyPeriod !== "undefined"
            ? { warrantyPeriod: payload.warrantyPeriod?.trim() || null }
            : {}),
          ...(typeof payload.categoryId !== "undefined"
            ? { categoryId: payload.categoryId }
            : {}),
          ...(typeof payload.brandId !== "undefined"
            ? { brandId: payload.brandId || null }
            : {}),
          ...(typeof payload.price !== "undefined"
            ? { price: payload.price }
            : {}),
          ...(typeof payload.salePrice !== "undefined"
            ? { salePrice: payload.salePrice }
            : {}),
          ...(typeof payload.costPrice !== "undefined"
            ? { costPrice: payload.costPrice }
            : {}),
          ...(typeof payload.discountType !== "undefined"
            ? { discountType: payload.discountType }
            : {}),
          ...(typeof payload.discountValue !== "undefined"
            ? { discountValue: payload.discountValue }
            : {}),
          ...(typeof payload.discountStartAt !== "undefined"
            ? { discountStartAt: parseDateValue(payload.discountStartAt) }
            : {}),
          ...(typeof payload.discountEndAt !== "undefined"
            ? { discountEndAt: parseDateValue(payload.discountEndAt) }
            : {}),
          ...(typeof payload.stock !== "undefined" ? { stock } : {}),
          ...(typeof payload.hasVariants !== "undefined"
            ? { hasVariants: payload.hasVariants }
            : typeof payload.variants !== "undefined"
              ? { hasVariants: payload.variants.length > 0 }
              : {}),
          ...(typeof payload.lowStockThreshold !== "undefined"
            ? { lowStockThreshold }
            : {}),
          ...(typeof payload.stock !== "undefined" ||
          typeof payload.lowStockThreshold !== "undefined" ||
          typeof payload.stockStatus !== "undefined"
            ? { stockStatus }
            : {}),
          ...(status ? { status } : {}),
          ...(typeof payload.isFeatured !== "undefined"
            ? { isFeatured: payload.isFeatured }
            : {}),
          ...(typeof payload.isTrending !== "undefined"
            ? { isTrending: payload.isTrending }
            : {}),
          ...(typeof payload.isNewArrival !== "undefined"
            ? { isNewArrival: payload.isNewArrival }
            : {}),
          ...(typeof payload.isCustomizable !== "undefined"
            ? { isCustomizable: Boolean(payload.isCustomizable) }
            : {}),
          ...(typeof payload.freeDelivery !== "undefined"
            ? { freeDelivery: Boolean(payload.freeDelivery) }
            : {}),
          ...(typeof payload.customizationRequirements !== "undefined"
            ? { customizationRequirements: payload.customizationRequirements === null ? Prisma.DbNull : payload.customizationRequirements as Prisma.InputJsonValue }
            : {}),
          ...(typeof payload.options !== "undefined"
            ? { options: payload.options === null ? Prisma.DbNull : payload.options as Prisma.InputJsonValue }
            : {}),
          ...(typeof payload.metaTitle !== "undefined"
            ? { metaTitle: payload.metaTitle?.trim() || null }
            : {}),
          ...(typeof payload.metaDescription !== "undefined"
            ? { metaDescription: payload.metaDescription?.trim() || null }
            : {}),
          ...(typeof payload.metaKeywords !== "undefined"
            ? { metaKeywords: payload.metaKeywords?.trim() || null }
            : {}),
          updatedById: userId || null,
        },
      });

      if (
        typeof payload.stock !== "undefined" ||
        typeof payload.lowStockThreshold !== "undefined"
      ) {
        await tx.inventory.upsert({
          where: { productId: id },
          update: {
            quantity: stock,
            lowStockThreshold,
          },
          create: {
            productId: id,
            quantity: stock,
            lowStockThreshold,
          },
        });

        const quantityDifference = stock - existingProduct.stock;
        if (quantityDifference !== 0) {
          await tx.inventoryLog.create({
            data: {
              productId: id,
              productName: nextName || existingProduct.name,
              type: quantityDifference > 0 ? "INCREASE" : "DECREASE",
              quantity: Math.abs(quantityDifference),
              note: "Product stock updated",
              createdById: userId || null,
            },
          });
        }
      }

      await syncProductImages(tx, id, payload.images);
      await syncProductTags(tx, id, payload.tags);
      if (typeof payload.variants !== "undefined") {
        await tx.productVariant.deleteMany({ where: { productId: id } });
        if (payload.variants.length > 0) {
          await tx.productVariant.createMany({
            data: payload.variants.map((variant) => ({
              productId: id,
              title: variant.title.trim(),
              sku: variant.sku.trim(),
              price: variant.price,
              salePrice: variant.salePrice ?? null,
              stock: variant.stock ?? 0,
              attributes: variant.attributes as Prisma.InputJsonValue,
              imageUrl: variant.imageUrl?.trim() || null,
            })),
          });
        }
      }

      return tx.product.findUnique({
        where: { id },
        include: productInclude,
      });
    });

    if (!product) {
      throw new AppError(500, responseMessages.common.serverError);
    }

    const obsoletePublicIds = replacedImagePublicIds
      .map((image) => image.publicId)
      .filter((publicId): publicId is string =>
        Boolean(publicId && !nextImagePublicIds.has(publicId)),
      );

    await deleteCloudinaryProductImages(obsoletePublicIds);

    return mapProduct(product);
  } catch (error) {
    throw error;
  }
};

const deleteProduct = async (id: string) => {
  try {
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        images: {
          select: {
            publicId: true,
          },
        },
        orderItems: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!existingProduct) {
      throw new AppError(404, responseMessages.common.notFound);
    }

    if (existingProduct.orderItems.length > 0) {
      const archivedProduct = await prisma.product.update({
        where: { id },
        data: { status: "ARCHIVED" },
        include: productInclude,
      });

      return mapProduct(archivedProduct);
    }

    await deleteCloudinaryProductImages(
      existingProduct.images
        .map((image) => image.publicId)
        .filter((publicId): publicId is string => Boolean(publicId)),
    );

    const deletedProduct = await prisma.product.delete({
      where: { id },
    });

    return {
      id: deletedProduct.id,
      name: deletedProduct.name,
    };
  } catch (error) {
    throw error;
  }
};

export const ProductService = {
  createProduct,
  getProducts,
  getProductById,
  getProductBySlug,
  updateProduct,
  deleteProduct,
};
