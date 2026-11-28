import type { Request, Response } from "express";
import asyncHandler from "../../utility/asyncHandler";
import { AppError } from "../../utility/AppError";
import { responseMessages } from "../../utility/responseMessages";
import sendResponse from "../../utility/sendResponse";
import { NotificationService } from "./notification.service";
import { parseNotificationQuery } from "./notification.validation";

const getNotifications = asyncHandler(async (req: Request, res: Response) => {
    const notifications = await NotificationService.getNotifications(parseNotificationQuery(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.notification.listed,
        data: notifications,
    });
});

const getNotificationSummary = asyncHandler(async (req: Request, res: Response) => {
    const summary = await NotificationService.getNotificationSummary(parseNotificationQuery(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.notification.summary,
        data: summary,
    });
});

const getStockNotifications = asyncHandler(async (req: Request, res: Response) => {
    const notifications = await NotificationService.getStockNotifications(parseNotificationQuery(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.notification.stock,
        data: notifications,
    });
});

const getOrderNotifications = asyncHandler(async (req: Request, res: Response) => {
    const notifications = await NotificationService.getPendingOrderNotifications(parseNotificationQuery(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.notification.orders,
        data: notifications,
    });
});

const getReviewNotifications = asyncHandler(async (req: Request, res: Response) => {
    const notifications = await NotificationService.getPendingReviewNotifications(parseNotificationQuery(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.notification.reviews,
        data: notifications,
    });
});

const getPromotionNotifications = asyncHandler(async (req: Request, res: Response) => {
    const notifications = await NotificationService.getPromotionNotifications(parseNotificationQuery(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.notification.promotions,
        data: notifications,
    });
});

export const NotificationController = {
    getNotifications,
    getNotificationSummary,
    getStockNotifications,
    getOrderNotifications,
    getReviewNotifications,
    getPromotionNotifications,
};
