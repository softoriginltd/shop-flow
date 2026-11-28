import type { Server, Socket } from "socket.io";
import { prisma } from "../../lib/prisma";

export type VisitorSummary = {
    liveVisitors: number;
    weeklyVisitors: number;
    monthlyVisitors: number;
    dailyVisitors: Array<{
        date: string;
        visitors: number;
    }>;
};

type VisitorPayload = {
    visitorId?: string;
    path?: string;
    referrer?: string | null;
    userAgent?: string | null;
};

let io: Server | null = null;
const activeVisitors = new Map<string, number>();

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addDays = (date: Date, days: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
};

const formatDateKey = (date: Date) => (
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
);

const getClientIp = (socket: Socket) => {
    const forwardedFor = socket.handshake.headers["x-forwarded-for"];
    const ip = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(",")[0];
    return ip?.trim() || socket.handshake.address || "unknown";
};

const normalizePayload = (payload: VisitorPayload) => {
    const visitorId = payload.visitorId?.trim().slice(0, 80);
    if (!visitorId) return null;

    const path = payload.path?.trim().slice(0, 500) || "/";

    return {
        visitorId,
        path,
        referrer: payload.referrer?.trim().slice(0, 500) || null,
        userAgent: payload.userAgent?.trim() || null,
    };
};

const getLiveVisitors = () => activeVisitors.size;

const getVisitorSummary = async (): Promise<VisitorSummary> => {
    const today = startOfDay(new Date());
    const latestEvent = await prisma.visitorEvent.findFirst({
        select: { createdAt: true },
        orderBy: { createdAt: "desc" },
    });
    const latestEventDay = latestEvent ? startOfDay(latestEvent.createdAt) : today;
    const rangeEnd = latestEventDay > today ? latestEventDay : today;
    const weekStart = addDays(rangeEnd, -6);
    const monthStart = addDays(rangeEnd, -29);
    const events = await prisma.visitorEvent.findMany({
        where: {
            createdAt: {
                gte: monthStart,
            },
        },
        select: {
            visitorId: true,
            createdAt: true,
        },
        orderBy: {
            createdAt: "asc",
        },
    });

    const weeklyVisitors = new Set<string>();
    const monthlyVisitors = new Set<string>();
    const dailyMap = new Map<string, Set<string>>();

    for (let index = 0; index < 30; index += 1) {
        dailyMap.set(formatDateKey(addDays(monthStart, index)), new Set());
    }

    events.forEach((event) => {
        monthlyVisitors.add(event.visitorId);
        if (event.createdAt >= weekStart) {
            weeklyVisitors.add(event.visitorId);
        }
        const date = formatDateKey(event.createdAt);
        dailyMap.get(date)?.add(event.visitorId);
    });

    return {
        liveVisitors: getLiveVisitors(),
        weeklyVisitors: weeklyVisitors.size,
        monthlyVisitors: monthlyVisitors.size,
        dailyVisitors: Array.from(dailyMap.entries()).map(([date, visitors]) => ({
            date,
            visitors: visitors.size,
        })),
    };
};

const broadcastVisitorSummary = async () => {
    if (!io) return;
    io.to("dashboard-visitors").emit("visitor:summary", await getVisitorSummary());
};

const trackVisitor = async (socket: Socket, payload: VisitorPayload) => {
    const normalized = normalizePayload(payload);
    if (!normalized) return;

    const currentVisitorId = socket.data.visitorId as string | undefined;
    if (!currentVisitorId) {
        activeVisitors.set(normalized.visitorId, (activeVisitors.get(normalized.visitorId) || 0) + 1);
        socket.data.visitorId = normalized.visitorId;
    } else if (currentVisitorId !== normalized.visitorId) {
        const currentCount = activeVisitors.get(currentVisitorId) || 0;
        if (currentCount <= 1) activeVisitors.delete(currentVisitorId);
        else activeVisitors.set(currentVisitorId, currentCount - 1);

        activeVisitors.set(normalized.visitorId, (activeVisitors.get(normalized.visitorId) || 0) + 1);
        socket.data.visitorId = normalized.visitorId;
    }

    await prisma.visitorEvent.create({
        data: {
            ...normalized,
            ipAddress: getClientIp(socket),
        },
    });

    await broadcastVisitorSummary();
};

const releaseVisitor = async (socket: Socket) => {
    const visitorId = socket.data.visitorId as string | undefined;
    if (!visitorId) return;

    const count = activeVisitors.get(visitorId) || 0;
    if (count <= 1) activeVisitors.delete(visitorId);
    else activeVisitors.set(visitorId, count - 1);

    await broadcastVisitorSummary();
};

const setVisitorSocketServer = (server: Server) => {
    io = server;
};

export const VisitorService = {
    getVisitorSummary,
    releaseVisitor,
    setVisitorSocketServer,
    trackVisitor,
};
