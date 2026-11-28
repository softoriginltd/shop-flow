import type { RequestHandler } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { ActivityLogService } from "./activityLog.service";
import type { ActivityAction, CreateActivityLogPayload } from "./activityLog.interface";

export const recordActivityLog = async (payload: CreateActivityLogPayload) => {
    try {
        await ActivityLogService.createActivityLog(payload);
    } catch (error) {
        console.error("Failed to record activity log:", error);
    }
};

const getAction = (method: string, pathname: string): ActivityAction | undefined => {
    if (pathname === "/api/v1/auth/logout") {
        return "LOGOUT";
    }

    return ({
        POST: "CREATE",
        PUT: "UPDATE",
        PATCH: "UPDATE",
        DELETE: "DELETE",
    } as Partial<Record<string, ActivityAction>>)[method];
};

const getModuleName = (pathname: string) => {
    const slug = pathname.replace(/^\/api\/v\d+\//, "").split("/")[0] ?? "";

    if (slug === "activity-logs" || !slug) {
        return undefined;
    }
    if (slug === "auth") {
        return pathname === "/api/v1/auth/logout" ? "Auth" : undefined;
    }

    return slug
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
};

export const activityLogAudit: RequestHandler = (req, res, next) => {
    const pathname = req.originalUrl.split("?")[0] ?? "/";
    const action = getAction(req.method, pathname);
    const module = getModuleName(pathname);

    if (!action || !module) {
        next();
        return;
    }

    res.on("finish", () => {
        const request = req as AuthenticatedRequest;
        const user = request.user;
        if (
            res.statusCode < 200
            || res.statusCode >= 300
            || !user
            || (user.type !== "ADMIN" && !user.roles.includes("SUPER_ADMIN"))
        ) {
            return;
        }

        void recordActivityLog({
            adminId: user.id,
            action,
            module,
            description: `${action.charAt(0) + action.slice(1).toLowerCase()} via ${req.method} ${pathname.split("/").slice(0, 4).join("/")}`,
            ...(req.ip ? { ipAddress: req.ip } : {}),
        });
    });

    next();
};
