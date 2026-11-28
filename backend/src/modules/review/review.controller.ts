import type { Request, Response } from "express";
import asyncHandler from "../../utility/asyncHandler";
import { AppError } from "../../utility/AppError";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { responseMessages } from "../../utility/responseMessages";
import sendResponse from "../../utility/sendResponse";
import { ReviewService } from "./review.service";
import {
    parseCreateReviewPayload,
    parseReviewListFilters,
    parseUpdateReviewPayload,
    parseUpdateReviewStatusPayload,
} from "./review.validation";

const getParamValue = (value: unknown) => typeof value === "string" ? value : undefined;

const getUploadedFiles = (req: Request) => Array.isArray(req.files)
    ? req.files as Express.Multer.File[]
    : [];

const createReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const review = await ReviewService.createReview(
        parseCreateReviewPayload(req.body),
        getUploadedFiles(req),
        req.user?.id,
    );

    sendResponse(res, 201, {
        success: true,
        message: responseMessages.review.created,
        data: review,
    });
});

const getReviews = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const reviews = await ReviewService.getReviews(parseReviewListFilters(req.query), req.user?.id);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.listed,
        data: reviews,
    });
});

const getReviewById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const review = await ReviewService.getReviewById(id, req.user?.id);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.found,
        data: review,
    });
});

const getReviewStatsByProduct = asyncHandler(async (req: Request, res: Response) => {
    const productId = getParamValue(req.params.productId);
    if (!productId) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const stats = await ReviewService.getReviewStatsByProduct(productId);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.stats,
        data: stats,
    });
});

const getReviewStatsByProductSlug = asyncHandler(async (req: Request, res: Response) => {
    const productSlug = getParamValue(req.params.productSlug);
    if (!productSlug) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const stats = await ReviewService.getReviewStatsByProductSlug(productSlug);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.stats,
        data: stats,
    });
});

const updateReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const review = await ReviewService.updateReview(
        id,
        parseUpdateReviewPayload(req.body),
        getUploadedFiles(req),
        req.user?.id,
    );

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.updated,
        data: review,
    });
});

const updateReviewStatus = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const review = await ReviewService.updateReviewStatus(id, parseUpdateReviewStatusPayload(req.body));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.statusUpdated,
        data: review,
    });
});

const deleteReview = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const review = await ReviewService.deleteReview(id);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.review.deleted,
        data: review,
    });
});

const toggleReviewLike = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id || !req.user?.id) {
        throw new AppError(401, "Unauthorized");
    }

    const review = await ReviewService.toggleReviewLike(id, req.user.id);

    sendResponse(res, 200, {
        success: true,
        message: "Review like updated successfully",
        data: review,
    });
});

export const ReviewController = {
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
