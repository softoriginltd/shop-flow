import { z } from "zod";
import { AppError } from "../../utility/AppError";
import type {
    CreateReviewPayload,
    ReviewItem,
    ReviewImagePayload,
    ReviewListFilters,
    ReviewStats,
    UpdateReviewPayload,
    UpdateReviewStatusPayload,
} from "./review.interface";

const imagePayloadSchema = z.object({
    url: z.string().trim().url(),
    publicId: z.string().trim().optional().nullable(),
    altText: z.string().trim().optional().nullable(),
    sortOrder: z.coerce.number().int().min(0).optional(),
});

const reviewBaseSchema = z.object({
    productId: z.string().trim().min(1),
    customerName: z.string().trim().min(1).max(120),
    email: z.string().trim().email().optional(),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().optional(),
    status: z.boolean().optional(),
    images: z.array(imagePayloadSchema).max(5).optional(),
});

export const createReviewSchema = reviewBaseSchema;

export const updateReviewSchema = reviewBaseSchema.partial().extend({
    keepImageIds: z.array(z.string().trim().min(1)).optional(),
});

export const updateReviewStatusSchema = z.object({
    status: z.boolean(),
});

export const reviewListQuerySchema = z.object({
    search: z.string().trim().optional(),
    productId: z.string().trim().optional(),
    productSlug: z.string().trim().optional(),
    status: z
        .enum(["true", "false"])
        .transform((value) => value === "true")
        .optional(),
    rating: z.coerce.number().int().min(1).max(5).optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
});

const formatZodMessage = (error: z.ZodError) => error.issues.map((issue) => issue.message).join(", ");

const parseJsonArrayField = (value: unknown) => {
    if (typeof value !== "string") return value;
    try {
        return JSON.parse(value);
    } catch {
        return value.split(",").map((item) => item.trim()).filter(Boolean);
    }
};

const normalizeReviewPayload = (payload: unknown) => {
    if (!payload || typeof payload !== "object") return payload;
    const next = { ...(payload as Record<string, unknown>) };
    if (typeof next.status === "string") next.status = next.status === "true";
    if (typeof next.images === "string") next.images = parseJsonArrayField(next.images);
    if (typeof next.keepImageIds === "string") next.keepImageIds = parseJsonArrayField(next.keepImageIds);
    return next;
};

const mapReviewImages = (
      images: z.infer<typeof imagePayloadSchema>[],
): ReviewImagePayload[] => images.map((image) => ({
      url: image.url,
      ...(typeof image.publicId !== "undefined" ? { publicId: image.publicId } : {}),
      ...(typeof image.altText !== "undefined" ? { altText: image.altText } : {}),
      ...(typeof image.sortOrder !== "undefined" ? { sortOrder: image.sortOrder } : {}),
}));

export const parseCreateReviewPayload = (payload: unknown): CreateReviewPayload => {
    try {
        const parsed = createReviewSchema.parse(normalizeReviewPayload(payload));

        return {
            productId: parsed.productId,
            customerName: parsed.customerName,
            rating: parsed.rating,
            ...(typeof parsed.email !== "undefined" ? { email: parsed.email } : {}),
            ...(typeof parsed.comment !== "undefined" ? { comment: parsed.comment } : {}),
            ...(typeof parsed.status !== "undefined" ? { status: parsed.status } : {}),
            ...(typeof parsed.images !== "undefined" ? { images: mapReviewImages(parsed.images) } : {}),
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            throw new AppError(400, formatZodMessage(error));
        }

        throw error;
    }
};

export const parseUpdateReviewPayload = (payload: unknown): UpdateReviewPayload => {
    try {
        const parsed = updateReviewSchema.parse(normalizeReviewPayload(payload));

        return {
            ...(typeof parsed.productId !== "undefined" ? { productId: parsed.productId } : {}),
            ...(typeof parsed.customerName !== "undefined" ? { customerName: parsed.customerName } : {}),
            ...(typeof parsed.email !== "undefined" ? { email: parsed.email } : {}),
            ...(typeof parsed.rating !== "undefined" ? { rating: parsed.rating } : {}),
            ...(typeof parsed.comment !== "undefined" ? { comment: parsed.comment } : {}),
            ...(typeof parsed.status !== "undefined" ? { status: parsed.status } : {}),
            ...(typeof parsed.images !== "undefined" ? { images: mapReviewImages(parsed.images) } : {}),
            ...(typeof parsed.keepImageIds !== "undefined" ? { keepImageIds: parsed.keepImageIds } : {}),
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            throw new AppError(400, formatZodMessage(error));
        }

        throw error;
    }
};

export const parseUpdateReviewStatusPayload = (payload: unknown): UpdateReviewStatusPayload => {
    try {
        return updateReviewStatusSchema.parse(payload);
    } catch (error) {
        if (error instanceof z.ZodError) {
            throw new AppError(400, formatZodMessage(error));
        }

        throw error;
    }
};

export const parseReviewListFilters = (query: unknown): ReviewListFilters => {
    try {
        const parsed = reviewListQuerySchema.parse(query);

        return {
            ...(parsed.search ? { search: parsed.search } : {}),
            ...(parsed.productId ? { productId: parsed.productId } : {}),
            ...(parsed.productSlug ? { productSlug: parsed.productSlug } : {}),
            ...(typeof parsed.status !== "undefined" ? { status: parsed.status } : {}),
            ...(typeof parsed.rating !== "undefined" ? { rating: parsed.rating } : {}),
            ...(typeof parsed.page !== "undefined" ? { page: parsed.page } : {}),
            ...(typeof parsed.limit !== "undefined" ? { limit: parsed.limit } : {}),
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            throw new AppError(400, formatZodMessage(error));
        }

        throw error;
    }
};

export const buildReviewInclude = (userId?: string) => ({
    product: {
        select: {
            id: true,
            name: true,
            slug: true,
            sku: true,
        },
    },
    images: {
        orderBy: [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }],
    },
    likes: userId
        ? {
            where: { userId },
            select: { userId: true },
        }
        : false,
    _count: {
        select: {
            likes: true,
        },
    },
});

export const reviewInclude = buildReviewInclude();

export const mapReview = (review: any): ReviewItem => ({
    id: review.id,
    productId: review.productId,
    customerName: review.customerName,
    email: review.email,
    rating: review.rating,
    comment: review.comment,
    status: review.status,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    images: review.images || [],
    likeCount: review._count?.likes || 0,
    likedByMe: Boolean(review.likes?.length),
    product: review.product,
});

export const buildReviewWhereClause = (filters: ReviewListFilters) => {
    const where: Record<string, unknown> = {};

    if (filters.productId) {
        where.productId = filters.productId;
    }

    if (filters.productSlug) {
        where.product = {
            slug: filters.productSlug,
        };
    }

    if (typeof filters.status !== "undefined") {
        where.status = filters.status;
    }

    if (typeof filters.rating !== "undefined") {
        where.rating = filters.rating;
    }

    if (filters.search?.trim()) {
        const search = filters.search.trim();
        where.OR = [
            { customerName: { contains: search } },
            { email: { contains: search } },
            { comment: { contains: search } },
        ];
    }

    return where;
};

export const buildCreateReviewData = (payload: CreateReviewPayload) => ({
    productId: payload.productId,
    customerName: payload.customerName.trim(),
    email: payload.email?.trim() || null,
    rating: payload.rating,
    comment: payload.comment?.trim() || null,
    status: typeof payload.status === "undefined" ? false : payload.status,
    ...(payload.images?.length
        ? {
            images: {
                create: payload.images.map((image, index) => ({
                    url: image.url,
                    publicId: image.publicId || null,
                    altText: image.altText || null,
                    sortOrder: image.sortOrder ?? index,
                })),
            },
        }
        : {}),
});

export const buildUpdateReviewData = (payload: UpdateReviewPayload) => ({
    ...(typeof payload.productId !== "undefined" ? { productId: payload.productId } : {}),
    ...(typeof payload.customerName !== "undefined" ? { customerName: payload.customerName.trim() } : {}),
    ...(typeof payload.email !== "undefined" ? { email: payload.email?.trim() || null } : {}),
    ...(typeof payload.rating !== "undefined" ? { rating: payload.rating } : {}),
    ...(typeof payload.comment !== "undefined" ? { comment: payload.comment?.trim() || null } : {}),
    ...(typeof payload.status !== "undefined" ? { status: payload.status } : {}),
});

export const mapReviewStats = (
    productId: string,
    totalReviews: number,
    averageRating: number | null,
    ratingGroups: { rating: number; _count: { _all: number } }[],
    productSlug?: string,
): ReviewStats => ({
    productId,
    ...(productSlug ? { productSlug } : {}),
    totalReviews,
    averageRating: Number((averageRating || 0).toFixed(1)),
    ratingDistribution: [5, 4, 3, 2, 1].map((rating) => ({
        rating,
        count: ratingGroups.find((group) => group.rating === rating)?._count._all || 0,
    })),
});
