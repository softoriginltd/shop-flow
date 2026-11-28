import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { AuthService } from "../modules/auth/auth.service";
import { AppError } from "../utility/AppError";
import { SUPER_ADMIN_EMAIL } from "../modules/rbac/rbac.constants";

type AuthenticatedUser = {
    id: string;
    email: string;
    type: "USER" | "ADMIN";
    roles: string[];
    permissions: string[];
};

export type AuthenticatedRequest = Request & {
    user?: AuthenticatedUser;
};

const getTokenFromRequest = (req: Request) => {
    const cookieToken = req.cookies?.accessToken as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
        ? authHeader.slice("Bearer ".length)
        : undefined;

    return cookieToken || bearerToken;
};

const getAuthenticatedUser = async (userId: string): Promise<AuthenticatedUser> => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            type: true,
            status: true,
            roles: {
                select: {
                    role: {
                        select: {
                            name: true,
                            permissions: {
                                select: {
                                    permission: {
                                        select: {
                                            name: true,
                                            module: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    });

    if (!user) {
        throw new AppError(401, "Unauthorized");
    }

    if (user.status !== "ACTIVE") {
        throw new AppError(403, "Account is not active");
    }

    const isSuperAdmin = isSuperAdminEmail(user.email);
    const roles = user.roles.map((userRole) => userRole.role.name);
    if (isSuperAdmin && !roles.includes("SUPER_ADMIN")) roles.push("SUPER_ADMIN");
    const permissions = user.roles.flatMap((userRole) => userRole.role.permissions.flatMap(({ permission }) => [
        permission.name,
        `${permission.module}.${permission.name}`,
    ]));
    if (isSuperAdmin) permissions.push("*");

    return {
        id: user.id,
        email: user.email,
        type: user.type,
        roles,
        permissions: Array.from(new Set(permissions)),
    };
};

export const authMiddleware = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const token = getTokenFromRequest(req);

        if (!token) {
            next(new AppError(401, "Unauthorized"));
            return;
        }

        const decoded = AuthService.verifyAccessToken(token);
        req.user = await getAuthenticatedUser(decoded.userId);

        next();
    } catch (error) {
        next(error instanceof AppError ? error : new AppError(401, "Unauthorized"));
    }
};


export const optionalAuthMiddleware = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const token = getTokenFromRequest(req);

        if (token) {
            const decoded = AuthService.verifyAccessToken(token);
            req.user = await getAuthenticatedUser(decoded.userId);
        }

        next();
    } catch {
        next();
    }
};
export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user?.id) {
        next(new AppError(401, "Unauthorized"));
        return;
    }

    if (req.user.type === "ADMIN" && req.user.roles.length === 0) {
        next();
        return;
    }
    if (isSuperAdminEmail(req.user.email)) {
        next();
        return;
    }

    const resource = req.baseUrl.split("/").filter(Boolean).at(-1)?.toLowerCase();
    const action = ({ GET: "read", POST: "create", PUT: "update", PATCH: "update", DELETE: "delete" } as Record<string, string>)[req.method];
    if (!resource || !action || !hasPermission(req.user.permissions, `${resource}.${action}`)) {
        next(new AppError(403, "Forbidden: admin access or matching permission required"));
        return;
    }
    next();
};

export const isSuperAdminEmail = (email?: string) =>
    email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL;

export const requireSuperAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user?.id) {
        next(new AppError(401, "Unauthorized"));
        return;
    }

    if (!isSuperAdminEmail(req.user.email)) {
        next(new AppError(403, "Forbidden: super admin access required"));
        return;
    }

    next();
};

const hasPermission = (permissions: string[], required: string) => {
    const [module] = required.split(".");
    return permissions.includes("*") || permissions.includes(required) || permissions.includes(`${module}.manage`) || permissions.includes("manage");
};

export const requirePermission = (...requiredPermissions: string[]) => (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
) => {
    if (!req.user?.id) {
        next(new AppError(401, "Unauthorized"));
        return;
    }

    if ((req.user.type === "ADMIN" && req.user.roles.length === 0) || isSuperAdminEmail(req.user.email)) {
        next();
        return;
    }

    const hasPermissions = requiredPermissions.every((permission) => hasPermission(req.user!.permissions || [], permission));

    if (!hasPermissions) {
        next(new AppError(403, "Forbidden: permission denied"));
        return;
    }

    next();
};
