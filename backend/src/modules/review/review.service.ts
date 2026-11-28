import { prisma } from "../../lib/prisma";
import { AppError } from "../../utility/AppError";
import { DashboardRealtimeService } from "../../realtime/dashboard";
import { uploadBufferToCloudinary, deleteFromCloudinary } from "../../utility/cloudinary";
import { buildPagination, buildPaginationMeta } from "../../utility/pagination";
import { responseMessages } from "../../utility/responseMessages";
import type {
    CreateReviewPayload,
    ReviewImagePayload,
    ReviewListFilters,
    UpdateReviewPayload,
    UpdateReviewStatusPayload,
} from "./review.interface";
import {
    buildCreateReviewData,
    buildReviewInclude,
    buildReviewWhereClause,
    buildUpdateReviewData,
    mapReview,
    mapReviewStats,
} from "./review.validation";

const ensureReviewProductExists = async (productId: string) => {
    const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { id: true },
    });

    if (!product) {
        throw new AppError(404, "Product not found");
    }
};

const uploadReviewImages = async (files: Express.Multer.File[] = []): Promise<ReviewImagePayload[]> => {
    const uploaded: ReviewImagePayload[] = [];

    for (const [index, file] of files.entries()) {
        const result = await uploadBufferToCloudinary({
            buffer: file.buffer,
            fileName: file.originalname,
            folder: "shop-flow/reviews",
            resourceType: "image",
        });

        uploaded.push({
            url: result.secure_url,
            publicId: result.public_id,
            altText: file.originalname,
            sortOrder: index,
        });
    }

    return uploaded;
};

const cleanupUploadedImages = async (images: ReviewImagePayload[]) => {
    await Promise.all(
        images
            .map((image) => image.publicId)
            .filter((publicId): publicId is string => Boolean(publicId))
            .map((publicId) => deleteFromCloudinary(publicId, "image").catch(() => undefined)),
    );
};

const createReview = async (payload: CreateReviewPayload, files: Express.Multer.File[] = [], userId?: string) => {
    const uploadedImages = await uploadReviewImages(files);

    try {
        await ensureReviewProductExists(payload.productId);

        const review = await prisma.review.create({
            data: buildCreateReviewData({
                ...payload,
                images: [...(payload.images || []), ...uploadedImages],
            }),
            include: buildReviewInclude(userId),
        });

        void DashboardRealtimeService.broadcastDashboardChanged();

        return mapReview(review);
    } catch (error) {
        await cleanupUploadedImages(uploadedImages);
        throw error;
    }
};

const getReviews = async (filters: ReviewListFilters = {}, userId?: string) => {
    const where = buildReviewWhereClause(filters);
    const { page, limit, skip } = buildPagination(filters);
    const [reviews, total] = await Promise.all([
        prisma.review.findMany({
            where,
            orderBy: [
                { createdAt: "desc" },
            ],
            skip,
            take: limit,
            include: buildReviewInclude(userId),
        }),
        prisma.review.count({ where }),
    ]);

    return {
        items: reviews.map((review) => mapReview(review)),
        total,
        meta: buildPaginationMeta(total, page, limit),
    };
};

const getReviewById = async (id: string, userId?: string) => {
    const review = await prisma.review.findUnique({
        where: { id },
        include: buildReviewInclude(userId),
    });

    if (!review) {
        throw new AppError(404, responseMessages.common.notFound);
    }

    return mapReview(review);
};

const getReviewStatsByProduct = async (productId: string) => {
    await ensureReviewProductExists(productId);

    const where = { productId, status: true };
    const [stats, ratingGroups] = await Promise.all([
        prisma.review.aggregate({
            where,
            _avg: { rating: true },
            _count: { id: true },
        }),
        prisma.review.groupBy({
            by: ["rating"],
            where,
            _count: { _all: true },
        }),
    ]);

    return mapReviewStats(productId, stats._count.id, stats._avg.rating, ratingGroups);
};

const getReviewStatsByProductSlug = async (productSlug: string) => {
    const product = await prisma.product.findUnique({
        where: { slug: productSlug },
        select: { id: true, slug: true },
    });

    if (!product) {
        throw new AppError(404, "Product not found");
    }

    const where = { product: { slug: product.slug }, status: true };
    const [stats, ratingGroups] = await Promise.all([
        prisma.review.aggregate({
            where,
            _avg: { rating: true },
            _count: { id: true },
        }),
        prisma.review.groupBy({
            by: ["rating"],
            where,
            _count: { _all: true },
        }),
    ]);

    return mapReviewStats(product.id, stats._count.id, stats._avg.rating, ratingGroups, product.slug);
};

const updateReview = async (id: string, payload: UpdateReviewPayload, files: Express.Multer.File[] = [], userId?: string) => {
    const uploadedImages = await uploadReviewImages(files);

    try {
        const existingReview = await prisma.review.findUnique({
            where: { id },
            include: { images: true },
        });

        if (!existingReview) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        if (payload.productId) {
            await ensureReviewProductExists(payload.productId);
        }

        const keepImageIds = typeof payload.keepImageIds === "undefined"
            ? existingReview.images.map((image) => image.id)
            : payload.keepImageIds;
        const removedImages = existingReview.images.filter((image) => !keepImageIds.includes(image.id));
        const newImages = [...(payload.images || []), ...uploadedImages];

        const review = await prisma.$transaction(async (tx) => {
            if (removedImages.length) {
                await tx.reviewImage.deleteMany({
                    where: {
                        id: { in: removedImages.map((image) => image.id) },
                    },
                });
            }

            if (newImages.length) {
                await tx.reviewImage.createMany({
                    data: newImages.map((image, index) => ({
                        reviewId: id,
                        url: image.url,
                        publicId: image.publicId || null,
                        altText: image.altText || null,
                        sortOrder: image.sortOrder ?? existingReview.images.length + index,
                    })),
                });
            }

            return tx.review.update({
                where: { id },
                data: buildUpdateReviewData(payload),
                include: buildReviewInclude(userId),
            });
        });

        await Promise.all(
            removedImages
                .map((image) => image.publicId)
                .filter((publicId): publicId is string => Boolean(publicId))
                .map((publicId) => deleteFromCloudinary(publicId, "image")),
        );

        void DashboardRealtimeService.broadcastDashboardChanged();

        return mapReview(review);
    } catch (error) {
        await cleanupUploadedImages(uploadedImages);
        throw error;
    }
};

const updateReviewStatus = async (id: string, payload: UpdateReviewStatusPayload) => {
    await getReviewById(id);

    const review = await prisma.review.update({
        where: { id },
        data: {
            status: payload.status,
        },
        include: buildReviewInclude(),
    });

    void DashboardRealtimeService.broadcastDashboardChanged();

    return mapReview(review);
};

const deleteReview = async (id: string) => {
    const existingReview = await prisma.review.findUnique({
        where: { id },
        include: { images: true },
    });

    if (!existingReview) {
        throw new AppError(404, responseMessages.common.notFound);
    }

    const deletedReview = await prisma.review.delete({
        where: { id },
    });

    await Promise.all(
        existingReview.images
            .map((image) => image.publicId)
            .filter((publicId): publicId is string => Boolean(publicId))
            .map((publicId) => deleteFromCloudinary(publicId, "image")),
    );

    void DashboardRealtimeService.broadcastDashboardChanged();

    return {
        id: deletedReview.id,
        productId: deletedReview.productId,
    };
};

const toggleReviewLike = async (reviewId: string, userId: string) => {
    const review = await prisma.review.findUnique({
        where: { id: reviewId },
        select: { id: true, status: true },
    });

    if (!review || !review.status) {
        throw new AppError(404, responseMessages.common.notFound);
    }

    const existingLike = await prisma.reviewLike.findUnique({
        where: {
            reviewId_userId: {
                reviewId,
                userId,
            },
        },
    });

    if (existingLike) {
        await prisma.reviewLike.delete({ where: { id: existingLike.id } });
    } else {
        await prisma.reviewLike.create({ data: { reviewId, userId } });
    }

    const updatedReview = await prisma.review.findUnique({
        where: { id: reviewId },
        include: buildReviewInclude(userId),
    });

    if (!updatedReview) {
        throw new AppError(404, responseMessages.common.notFound);
    }

    return mapReview(updatedReview);
};

export const ReviewService = {
    createReview,
    getReviews,
    getReviewById,
    getReviewStatsByProduct,
    getReviewStatsByProductSlug,
    updateReview,
    updateReviewStatus,
    deleteReview,
    toggleReviewLike,
};
