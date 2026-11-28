export type OrderSource = "WHATSAPP" | "MESSENGER" | "EMAIL_FORM" | "COD";

export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "COMPLETED" | "CANCELLED";
export type OrderOrigin = "WEBSITE" | "ADMIN_MANUAL";

export type OrderItemInput = {
    productId?: string | null;
    variantId?: string;
    productName?: string;
    unitPrice?: number;
    quantity?: number;
};

export type OrderItem = {
    id: string;
    orderRequestId: string;
    productId: string | null;
    productName: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
    product: {
        id: string;
        name: string;
        slug: string;
        sku: string;
    } | null;
};

export type OrderRequestItem = {
    id: string;
    orderNumber: string;
    customerName: string;
    phone: string;
    email: string | null;
    address: string;
    message: string | null;
    channel: OrderSource;
    origin: OrderOrigin;
    createdById: string | null;
    createdByName: string | null;
    status: OrderStatus;
    estimatedTotal: number | null;
    deliveryArea: string | null;
    deliveryFee: number;
    paymentMethod: string;
    adminNote: string | null;
    createdAt: Date;
    updatedAt: Date;
    items: OrderItem[];
};

export type OrderListFilters = {
    search?: string;
    status?: OrderStatus;
    channel?: OrderSource;
    origin?: OrderOrigin;
    phone?: string;
    page?: number;
    limit?: number;
};

export type CreateOrderPayload = {
    customerName: string;
    phone: string;
    email?: string;
    address: string;
    message?: string;
    channel: OrderSource;
    deliveryArea?: "INSIDE_DHAKA" | "OUTSIDE_DHAKA" | "NATIONWIDE_FREE";
    items: OrderItemInput[];
};

export type UpdateOrderPayload = Partial<Omit<CreateOrderPayload, "channel">> & {
    channel?: OrderSource;
    email?: string | null;
    message?: string | null;
    status?: OrderStatus;
    adminNote?: string | null;
    estimatedTotal?: number | null;
};

export type UpdateOrderStatusPayload = {
    status: OrderStatus;
    adminNote?: string | null;
};
