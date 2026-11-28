import type { Request, Response } from "express";
import asyncHandler from "../../utility/asyncHandler";
import { AppError } from "../../utility/AppError";
import { responseMessages } from "../../utility/responseMessages";
import sendResponse from "../../utility/sendResponse";
import { OrderService } from "./order.service";
import {
    parseCreateOrderPayload,
    parseOrderListFilters,
    parseUpdateOrderPayload,
    parseUpdateOrderStatusPayload,
} from "./order.validation";

const getParamValue = (value: unknown) => typeof value === "string" ? value : undefined;

const createOrder = asyncHandler(async (req: Request, res: Response) => {
    const order = await OrderService.createOrder(parseCreateOrderPayload(req.body));

    sendResponse(res, 201, {
        success: true,
        message: responseMessages.order.created,
        data: order,
    });
});

const createManualOrder = asyncHandler(async (req: Request, res: Response) => {
    const order = await OrderService.createOrder(parseCreateOrderPayload(req.body), {
        origin: "ADMIN_MANUAL",
        createdById: req.user?.id ?? null,
        createdByName: req.user?.email ?? null,
    });

    sendResponse(res, 201, {
        success: true,
        message: responseMessages.order.created,
        data: order,
    });
});

const getOrders = asyncHandler(async (req: Request, res: Response) => {
    const orders = await OrderService.getOrders(parseOrderListFilters(req.query));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.listed,
        data: orders,
    });
});

const getOrderSummary = asyncHandler(async (_req: Request, res: Response) => {
    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.listed,
        data: await OrderService.getOrderSummary(),
    });
});

const getOrderById = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const order = await OrderService.getOrderById(id);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.found,
        data: order,
    });
});

const getOrderByNumber = asyncHandler(async (req: Request, res: Response) => {
    const orderNumber = getParamValue(req.params.orderNumber);
    if (!orderNumber) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const order = await OrderService.getOrderByNumber(orderNumber);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.found,
        data: order,
    });
});

const updateOrder = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const order = await OrderService.updateOrder(id, parseUpdateOrderPayload(req.body));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.updated,
        data: order,
    });
});

const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const order = await OrderService.updateOrderStatus(id, parseUpdateOrderStatusPayload(req.body));

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.statusUpdated,
        data: order,
    });
});

const deleteOrder = asyncHandler(async (req: Request, res: Response) => {
    const id = getParamValue(req.params.id);
    if (!id) {
        throw new AppError(400, responseMessages.common.invalidInput);
    }

    const order = await OrderService.deleteOrder(id);

    sendResponse(res, 200, {
        success: true,
        message: responseMessages.order.deleted,
        data: order,
    });
});

export const OrderController = {
    createOrder,
    createManualOrder,
    getOrders,
    getOrderSummary,
    getOrderById,
    getOrderByNumber,
    updateOrder,
    updateOrderStatus,
    deleteOrder,
};
