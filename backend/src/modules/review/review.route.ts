import { Router } from "express";
import { authMiddleware, optionalAuthMiddleware, requireAdmin } from "../../middleware/auth";
import { validateRequest } from "../../middleware/validateRequest";
import { reviewImageUpload } from "../../utility/uploader";
import { ReviewController } from "./review.controller";
import {
    reviewListQuerySchema,
    updateReviewStatusSchema,
} from "./review.validation";

const router = Router();

router.get("/", optionalAuthMiddleware, validateRequest({ query: reviewListQuerySchema }), ReviewController.getReviews);
router.get("/product/slug/:productSlug/stats", ReviewController.getReviewStatsByProductSlug);
router.get("/product/:productId/stats", ReviewController.getReviewStatsByProduct);
router.get("/:id", optionalAuthMiddleware, ReviewController.getReviewById);
router.post("/", optionalAuthMiddleware, reviewImageUpload, ReviewController.createReview);
router.post("/:id/like", authMiddleware, ReviewController.toggleReviewLike);
router.patch("/:id", authMiddleware, requireAdmin, reviewImageUpload, ReviewController.updateReview);
router.patch("/:id/status", authMiddleware, requireAdmin, validateRequest({ body: updateReviewStatusSchema }), ReviewController.updateReviewStatus);
router.delete("/:id", authMiddleware, requireAdmin, ReviewController.deleteReview);

export const ReviewRoutes = router;
