import bcrypt from "bcrypt";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utility/AppError";
import { DashboardRealtimeService } from "../../realtime/dashboard";
import { buildPagination, buildPaginationMeta } from "../../utility/pagination";
import { responseMessages } from "../../utility/responseMessages";
import type { CreateUserPayload, UpdateProfilePayload, UpdateUserPayload, UserListFilters } from "./user.interface";
import { buildUserWhereClause, mapUser } from "./user.validation";
import { SUPER_ADMIN_EMAIL } from "../rbac/rbac.constants";

const getSaltRounds = () => Number(config.bcrypt_salt_rounds || 12);
const normalizeEmail = (email: string) => email.trim().toLowerCase();
const isSuperAdminEmail = (email: string) => normalizeEmail(email) === SUPER_ADMIN_EMAIL;

const userRoleInclude = {
    roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
} as const;

const validateAssignedRoles = async (roleIds: string[], email: string) => {
    if (!roleIds.length) return [];
    const roles = await prisma.role.findMany({ where: { id: { in: roleIds } }, select: { id: true, name: true } });
    if (roles.length !== roleIds.length) throw new AppError(404, "One or more roles were not found");
    if (roles.some((role) => role.name === "SUPER_ADMIN") && !isSuperAdminEmail(email)) {
        throw new AppError(403, "The SUPER_ADMIN role cannot be assigned to another user");
    }
    return roles;
};

const ensureEmailIsUnique = async (email: string, excludeId?: string) => {
    try {
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizeEmail(email) },
            select: { id: true },
        });

        if (existingUser && existingUser.id !== excludeId) {
            throw new AppError(409, "Email already registered");
        }
    } catch (error) {
        throw error;
    }
};

const createUser = async (payload: CreateUserPayload, actorEmail?: string, actorPermissions: string[] = []) => {
    try {
        await ensureEmailIsUnique(payload.email);
        const email = normalizeEmail(payload.email);
        if (isSuperAdminEmail(email)) throw new AppError(403, "The super admin account must be provisioned outside this API");

        if (payload.type === "ADMIN" && !isSuperAdminEmail(actorEmail || "")) {
            throw new AppError(403, "Only super admin can create admin accounts");
        }
        if (payload.roleIds?.length && !isSuperAdminEmail(actorEmail || "") && !actorPermissions.includes("users.assign")) {
            throw new AppError(403, "You do not have permission to assign roles");
        }
        const assignedRoles = await validateAssignedRoles(payload.roleIds || [], email);

        const password = await bcrypt.hash(payload.password, getSaltRounds());
        const user = await prisma.$transaction(async (tx) => {
            const created = await tx.user.create({
                data: {
                name: payload.name.trim(),
                email,
                password,
                phone: payload.phone?.trim() || null,
                avatar: payload.avatar?.trim() || null,
                type: payload.type ?? "USER",
                status: payload.status ?? "ACTIVE",
                },
            });
            if (payload.roleIds?.length) {
                await tx.userRole.createMany({ data: payload.roleIds.map((roleId) => ({ userId: created.id, roleId })) });
            }
            return tx.user.findUnique({ where: { id: created.id }, include: userRoleInclude });
        });

        if (!user) throw new AppError(500, responseMessages.common.serverError);

        void DashboardRealtimeService.broadcastDashboardChanged();

        return mapUser(user);
    } catch (error) {
        throw error;
    }
};

const getUsers = async (filters: UserListFilters = {}) => {
    try {
        const where = buildUserWhereClause(filters);
        const { page, limit, skip } = buildPagination(filters);
        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                orderBy: [
                    { createdAt: "desc" },
                ],
                skip,
                take: limit,
                include: userRoleInclude,
            }),
            prisma.user.count({ where }),
        ]);

        return {
            items: users.map((user) => mapUser(user)),
            total,
            meta: buildPaginationMeta(total, page, limit),
        };
    } catch (error) {
        throw error;
    }
};

const getUserById = async (id: string) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id },
            include: userRoleInclude,
        });

        if (!user) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        return mapUser(user);
    } catch (error) {
        throw error;
    }
};

const updateUser = async (id: string, payload: UpdateUserPayload, actorEmail?: string) => {
    try {
        const existingUser = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                email: true,
                type: true,
                roles: { include: { role: { select: { id: true, name: true } } } },
            },
        });

        if (!existingUser) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        const actorIsSuperAdmin = Boolean(actorEmail && isSuperAdminEmail(actorEmail));
        const targetIsSuperAdmin = isSuperAdminEmail(existingUser.email);

        if (payload.email) {
            const nextEmail = normalizeEmail(payload.email);
            if (!targetIsSuperAdmin && isSuperAdminEmail(nextEmail)) {
                throw new AppError(403, "Super admin email is reserved");
            }

            await ensureEmailIsUnique(payload.email, id);
        }

        if (typeof payload.type !== "undefined") {
            if (!actorIsSuperAdmin) {
                throw new AppError(403, "Only super admin can change user roles");
            }

            if (targetIsSuperAdmin && payload.type !== "ADMIN") {
                throw new AppError(403, "Super admin role cannot be changed");
            }
        }

        if (typeof payload.roleIds !== "undefined" && !actorIsSuperAdmin) {
            throw new AppError(403, "Only super admin can assign roles");
        }
        const assignedRoles = typeof payload.roleIds !== "undefined"
            ? await validateAssignedRoles(payload.roleIds, existingUser.email)
            : undefined;
        if (targetIsSuperAdmin && assignedRoles && !assignedRoles.some((role) => role.name === "SUPER_ADMIN")) {
            throw new AppError(400, "The super admin must keep the SUPER_ADMIN role");
        }
        if (targetIsSuperAdmin && typeof payload.roleIds !== "undefined" && payload.roleIds.length === 0) {
            throw new AppError(400, "The super admin must keep at least one role");
        }

        if (targetIsSuperAdmin && payload.email && !isSuperAdminEmail(payload.email)) {
            throw new AppError(403, "Super admin email cannot be changed");
        }

        const password = payload.password
            ? await bcrypt.hash(payload.password, getSaltRounds())
            : undefined;

        const user = await prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id },
                data: {
                ...(typeof payload.name !== "undefined" ? { name: payload.name.trim() } : {}),
                ...(typeof payload.email !== "undefined" ? { email: normalizeEmail(payload.email) } : {}),
                ...(typeof password !== "undefined" ? { password, refreshTokenHash: null, passwordChangedAt: new Date() } : {}),
                ...(typeof payload.phone !== "undefined" ? { phone: payload.phone?.trim() || null } : {}),
                ...(typeof payload.avatar !== "undefined" ? { avatar: payload.avatar?.trim() || null } : {}),
                ...(typeof payload.type !== "undefined" ? { type: payload.type } : {}),
                ...(typeof payload.status !== "undefined" ? { status: payload.status } : {}),
                ...(assignedRoles ? { type: "USER" as const } : {}),
                },
            });
            if (payload.roleIds) {
                await tx.userRole.deleteMany({ where: { userId: id } });
                if (payload.roleIds.length) await tx.userRole.createMany({ data: payload.roleIds.map((roleId) => ({ userId: id, roleId })) });
            }
            return tx.user.findUnique({ where: { id }, include: userRoleInclude });
        });

        if (!user) throw new AppError(500, responseMessages.common.serverError);

        void DashboardRealtimeService.broadcastDashboardChanged();

        return mapUser(user);
    } catch (error) {
        throw error;
    }
};

const getProfile = async (userId: string) => {
    try {
        return getUserById(userId);
    } catch (error) {
        throw error;
    }
};

const updateProfile = async (userId: string, payload: UpdateProfilePayload) => {
    try {
        await getUserById(userId);

        const user = await prisma.user.update({
            where: { id: userId },
            data: {
                ...(typeof payload.name !== "undefined" ? { name: payload.name.trim() } : {}),
                ...(typeof payload.phone !== "undefined" ? { phone: payload.phone?.trim() || null } : {}),
                ...(typeof payload.avatar !== "undefined" ? { avatar: payload.avatar?.trim() || null } : {}),
            },
            include: userRoleInclude,
        });

        void DashboardRealtimeService.broadcastDashboardChanged();

        return mapUser(user);
    } catch (error) {
        throw error;
    }
};

const deleteUser = async (id: string) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                email: true,
                type: true,
            },
        });

        if (!user) {
            throw new AppError(404, responseMessages.common.notFound);
        }

        if (isSuperAdminEmail(user.email)) {
            throw new AppError(403, "Super admin cannot be deleted");
        }

        const deletedUser = await prisma.user.delete({
            where: { id },
        });

        void DashboardRealtimeService.broadcastDashboardChanged();

        return {
            id: deletedUser.id,
            email: deletedUser.email,
        };
    } catch (error) {
        throw error;
    }
};

export const UserService = {
    createUser,
    getUsers,
    getUserById,
    updateUser,
    getProfile,
    updateProfile,
    deleteUser,
};
