import { prisma } from "../../lib/prisma";
import type {
    NotificationItem,
    NotificationQuery,
    NotificationSummary,
    OrderNotificationItem,
    PromotionNotificationItem,
    ReviewNotificationItem,
    StockNotificationItem,
} from "./notification.interface";
import { getExpiryDateLimit, getNotificationLimit } from "./notification.validation";

const countInitialValue: NotificationSummary["byType"] = {
    ORDER: 0,
    REVIEW: 0,
    STOCK: 0,
    COUPON: 0,
    DISCOUNT: 0,
    BANNER: 0,
};

const buildSummary = (items: NotificationItem[]): NotificationSummary => ({
    total: items.length,
    critical: items.filter((item) => item.severity === "CRITICAL").length,
    warning: items.filter((item) => item.severity === "WARNING").length,
    info: items.filter((item) => item.severity === "INFO").length,
    byType: items.reduce((counts, item) => ({
        ...counts,
        [item.type]: counts[item.type] + 1,
    }), countInitialValue),
});

const getStockNotifications = async (query: NotificationQuery = {}): Promise<StockNotificationItem[]> => {
    try {
        const limit = getNotificationLimit(query);

        const products = await prisma.product.findMany({
            where: {
                OR: [
                    { stockStatus: "LOW_STOCK" },
                    { stockStatus: "OUT_OF_STOCK" },
                    { stock: { lte: 3 } },
                ],
            },
            select: {
                id: true,
                name: true,
                sku: true,
                stock: true,
                lowStockThreshold: true,
                stockStatus: true,
            },
            orderBy: [
                { stock: "asc" },
                { name: "asc" },
            ],
            take: limit,
        });

        return products.map((product) => ({
            productId: product.id,
            name: product.name,
            sku: product.sku,
            stock: product.stock,
            lowStockThreshold: product.lowStockThreshold,
            stockStatus: product.stockStatus,
        }));
    } catch (error) {
        throw error;
    }
};

const getPendingOrderNotifications = async (query: NotificationQuery = {}): Promise<OrderNotificationItem[]> => {
    try {
        const limit = getNotificationLimit(query);

        const orders = await prisma.orderRequest.findMany({
            where: { status: "PENDING" },
            select: {
                id: true,
                orderNumber: true,
                customerName: true,
                phone: true,
                status: true,
                estimatedTotal: true,
                createdAt: true,
            },
            orderBy: { createdAt: "asc" },
            take: limit,
        });

        return orders.map((order) => ({
            id: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            phone: order.phone,
            status: order.status,
            estimatedTotal: order.estimatedTotal === null ? null : Number(order.estimatedTotal),
            createdAt: order.createdAt,
        }));
    } catch (error) {
        throw error;
    }
};

const getPendingReviewNotifications = async (query: NotificationQuery = {}): Promise<ReviewNotificationItem[]> => {
    try {
        const limit = getNotificationLimit(query);

        const reviews = await prisma.review.findMany({
            where: { status: false },
            select: {
                id: true,
                productId: true,
                customerName: true,
                rating: true,
                createdAt: true,
                product: {
                    select: { name: true },
                },
            },
            orderBy: { createdAt: "asc" },
            take: limit,
        });

        return reviews.map((review) => ({
            id: review.id,
            productId: review.productId,
            productName: review.product.name,
            customerName: review.customerName,
            rating: review.rating,
            createdAt: review.createdAt,
        }));
    } catch (error) {
        throw error;
    }
};

const getPromotionNotifications = async (query: NotificationQuery = {}): Promise<PromotionNotificationItem[]> => {
    try {
        const now = new Date();
        const expiryLimit = getExpiryDateLimit(query);
        const limit = getNotificationLimit(query);

        const [coupons, discounts, banners] = await Promise.all([
            prisma.coupon.findMany({
                where: {
                    status: true,
                    endDate: {
                        gte: now,
                        lte: expiryLimit,
                    },
                },
                select: {
                    id: true,
                    code: true,
                    endDate: true,
                },
                orderBy: { endDate: "asc" },
                take: limit,
            }),
            prisma.discount.findMany({
                where: {
                    status: true,
                    endDate: {
                        gte: now,
                        lte: expiryLimit,
                    },
                },
                select: {
                    id: true,
                    name: true,
                    endDate: true,
                },
                orderBy: { endDate: "asc" },
                take: limit,
            }),
            prisma.banner.findMany({
                where: {
                    isActive: true,
                    expiryAt: {
                        gte: now,
                        lte: expiryLimit,
                    },
                },
                select: {
                    id: true,
                    title: true,
                    expiryAt: true,
                },
                orderBy: { expiryAt: "asc" },
                take: limit,
            }),
        ]);

        const getDaysLeft = (date: Date) => Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        return [
            ...coupons.map((coupon) => ({
                id: coupon.id,
                type: "COUPON" as const,
                title: coupon.code,
                expiresAt: coupon.endDate,
                daysLeft: getDaysLeft(coupon.endDate),
            })),
            ...discounts.map((discount) => ({
                id: discount.id,
                type: "DISCOUNT" as const,
                title: discount.name,
                expiresAt: discount.endDate,
                daysLeft: getDaysLeft(discount.endDate),
            })),
            ...banners
                .filter((banner) => banner.expiryAt)
                .map((banner) => ({
                    id: banner.id,
                    type: "BANNER" as const,
                    title: banner.title,
                    expiresAt: banner.expiryAt!,
                    daysLeft: getDaysLeft(banner.expiryAt!),
                })),
        ].sort((first, second) => first.expiresAt.getTime() - second.expiresAt.getTime()).slice(0, limit);
    } catch (error) {
        throw error;
    }
};

const getNotifications = async (query: NotificationQuery = {}) => {
    try {
        const limit = getNotificationLimit(query);
        const [stocks, orders, reviews, promotions] = await Promise.all([
            getStockNotifications(query),
            getPendingOrderNotifications(query),
            getPendingReviewNotifications(query),
            getPromotionNotifications(query),
        ]);

        const now = new Date();
        const items: NotificationItem[] = [
            ...stocks.map((product) => ({
                id: `stock-${product.productId}`,
                type: "STOCK" as const,
                severity: product.stock <= 0 ? "CRITICAL" as const : "WARNING" as const,
                title: product.stock <= 0 ? "Product out of stock" : "Product stock is low",
                message: `${product.name} (${product.sku}) has ${product.stock} item(s) available.`,
                actionUrl: `/dashboard/products/${product.productId}`,
                createdAt: now,
                reference: {
                    id: product.productId,
                    label: product.name,
                },
            })),
            ...orders.map((order) => ({
                id: `order-${order.id}`,
                type: "ORDER" as const,
                severity: "INFO" as const,
                title: "New order inquiry pending",
                message: `${order.customerName} submitted order ${order.orderNumber}.`,
                actionUrl: `/dashboard/orders/${order.id}`,
                createdAt: order.createdAt,
                reference: {
                    id: order.id,
                    label: order.orderNumber,
                },
            })),
            ...reviews.map((review) => ({
                id: `review-${review.id}`,
                type: "REVIEW" as const,
                severity: "INFO" as const,
                title: "Review waiting for approval",
                message: `${review.customerName} left a ${review.rating}-star review for ${review.productName}.`,
                actionUrl: `/dashboard/reviews/${review.id}`,
                createdAt: review.createdAt,
                reference: {
                    id: review.id,
                    label: review.productName,
                },
            })),
            ...promotions.map((promotion) => ({
                id: `${promotion.type.toLowerCase()}-${promotion.id}`,
                type: promotion.type,
                severity: promotion.daysLeft <= 1 ? "CRITICAL" as const : "WARNING" as const,
                title: `${promotion.type.toLowerCase()} expiring soon`,
                message: `${promotion.title} expires in ${promotion.daysLeft} day(s).`,
                actionUrl: `/dashboard/${promotion.type.toLowerCase()}s/${promotion.id}`,
                createdAt: promotion.expiresAt,
                reference: {
                    id: promotion.id,
                    label: promotion.title,
                },
            })),
        ]
            .filter((item) => !query.type || item.type === query.type)
            .filter((item) => !query.severity || item.severity === query.severity)
            .sort((first, second) => {
                const severityWeight = { CRITICAL: 3, WARNING: 2, INFO: 1 };
                const severityDifference = severityWeight[second.severity] - severityWeight[first.severity];
                return severityDifference || second.createdAt.getTime() - first.createdAt.getTime();
            })
            .slice(0, limit);

        return {
            items,
            summary: buildSummary(items),
        };
    } catch (error) {
        throw error;
    }
};

const getNotificationSummary = async (query: NotificationQuery = {}) => {
    try {
        const notifications = await getNotifications({
            ...query,
            limit: query.limit ?? 100,
        });

        return notifications.summary;
    } catch (error) {
        throw error;
    }
};

export const NotificationService = {
    getNotifications,
    getNotificationSummary,
    getStockNotifications,
    getPendingOrderNotifications,
    getPendingReviewNotifications,
    getPromotionNotifications,
};
