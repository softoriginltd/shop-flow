import { prisma } from "../../lib/prisma";
import { AppError } from "../../utility/AppError";
import { PREVIOUS_SUPER_ADMIN_EMAIL, SUPER_ADMIN_EMAIL } from "./rbac.constants";

const permissionActions = ["read", "create", "update", "delete", "assign"] as const;
const permissionModules = [
  "users", "roles", "permissions", "products", "product-images", "categories", "brands", "tags",
  "orders", "inventories", "discounts", "coupons", "reviews", "banners", "media", "seo", "settings",
  "activity-logs", "analytics", "reports", "notifications", "dashboard",
];
const reservedRoles = new Set(["SUPER_ADMIN"]);
const legacyDefaultsCleanupMarker = "system.rbac-default-roles-removed-v1";

const translateUniqueConflict = (error: unknown, label: string): never => {
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
    throw new AppError(409, `${label} already exists`);
  }
  throw error;
};

const bootstrapDefaults = async () => {
  await prisma.permission.createMany({
    data: permissionModules.flatMap((module) => permissionActions.map((action) => ({ module, name: `${module}.${action}` }))),
    skipDuplicates: true,
  });
  const cleanupMarker = await prisma.permission.findUnique({ where: { name: legacyDefaultsCleanupMarker }, select: { id: true } });
  if (!cleanupMarker) {
    const oldDefaultRoles = await prisma.role.findMany({ where: { name: { in: ["ADMIN", "CUSTOMER", "USER"] } }, select: { id: true } });
    const oldDefaultRoleIds = oldDefaultRoles.map(({ id }) => id);
    await prisma.$transaction(async (tx) => {
      if (oldDefaultRoleIds.length) {
        await tx.userRole.deleteMany({ where: { roleId: { in: oldDefaultRoleIds } } });
        await tx.rolePermission.deleteMany({ where: { roleId: { in: oldDefaultRoleIds } } });
        await tx.role.deleteMany({ where: { id: { in: oldDefaultRoleIds } } });
      }
      await tx.user.updateMany({ where: { type: "ADMIN", email: { not: SUPER_ADMIN_EMAIL } }, data: { type: "USER" } });
      await tx.permission.create({ data: { name: legacyDefaultsCleanupMarker, module: "system-internal" } });
    });
  }
  const permissions = await prisma.permission.findMany({
    where: { name: { not: legacyDefaultsCleanupMarker } },
    select: { id: true, module: true, name: true },
  });

  const superAdminRole = await prisma.role.upsert({
    where: { name: "SUPER_ADMIN" },
    create: { name: "SUPER_ADMIN" },
    update: {},
    select: { id: true },
  });
  await prisma.rolePermission.createMany({
    data: permissions.map(({ id: permissionId }) => ({ roleId: superAdminRole.id, permissionId })),
    skipDuplicates: true,
  });

  const superAdmin = await prisma.user.findUnique({
    where: { email: SUPER_ADMIN_EMAIL },
    select: { id: true },
  });
  if (superAdmin) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: superAdmin.id, roleId: superAdminRole.id } },
      create: { userId: superAdmin.id, roleId: superAdminRole.id },
      update: {},
    });
    await prisma.user.update({ where: { id: superAdmin.id }, data: { type: "ADMIN" } });
  }

  const previousSuperAdmin = await prisma.user.findUnique({ where: { email: PREVIOUS_SUPER_ADMIN_EMAIL }, select: { id: true, email: true } });
  if (previousSuperAdmin && previousSuperAdmin.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
    await prisma.userRole.deleteMany({ where: { userId: previousSuperAdmin.id, roleId: superAdminRole.id } });
    await prisma.user.update({ where: { id: previousSuperAdmin.id }, data: { type: "USER" } });
  }

};

const ensurePermissionIdsExist = async (permissionIds: string[]) => {
  if (!permissionIds.length) return;
  const count = await prisma.permission.count({ where: { id: { in: permissionIds } } });
  if (count !== permissionIds.length) throw new AppError(404, "One or more permissions were not found");
};

const ensureRoleIdsExist = async (roleIds: string[]) => {
  if (!roleIds.length) return [];
  const roles = await prisma.role.findMany({ where: { id: { in: roleIds } }, select: { id: true, name: true } });
  if (roles.length !== roleIds.length) throw new AppError(404, "One or more roles were not found");
  return roles;
};

const listRoles = async () => prisma.role.findMany({
  orderBy: { name: "asc" },
  include: {
    permissions: { include: { permission: true }, orderBy: { permission: { module: "asc" } } },
    _count: { select: { users: true } },
  },
}).then((roles) => roles.map((role) => ({
  id: role.id,
  name: role.name,
  permissions: role.permissions.map(({ permission }) => permission),
  userCount: role._count.users,
  createdAt: role.createdAt,
  updatedAt: role.updatedAt,
})));

const getRole = async (id: string) => {
  const role = await prisma.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
  });
  if (!role) throw new AppError(404, "Role not found");
  return {
    id: role.id,
    name: role.name,
    permissions: role.permissions.map(({ permission }) => permission),
    userCount: role._count.users,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  };
};

const createRole = async (payload: { name: string; permissionIds?: string[] | undefined }) => {
  const name = payload.name.trim();
  if (reservedRoles.has(name.toUpperCase())) throw new AppError(409, "That role name is reserved");
  await ensurePermissionIdsExist(payload.permissionIds || []);
  try {
    const role = await prisma.role.create({
      data: {
        name,
        ...(payload.permissionIds?.length ? {
          permissions: { create: payload.permissionIds.map((permissionId) => ({ permission: { connect: { id: permissionId } } })) },
        } : {}),
      },
    });
    return getRole(role.id);
  } catch (error) {
    return translateUniqueConflict(error, "Role name");
  }
};

const updateRole = async (id: string, payload: { name?: string | undefined; permissionIds?: string[] | undefined }) => {
  const existing = await prisma.role.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!existing) throw new AppError(404, "Role not found");
  if (reservedRoles.has(existing.name)) throw new AppError(403, `The ${existing.name} role is reserved`);
  if (payload.name && reservedRoles.has(payload.name.trim().toUpperCase())) throw new AppError(409, "That role name is reserved");
  if (payload.permissionIds) await ensurePermissionIdsExist(payload.permissionIds);

  try {
    await prisma.$transaction(async (tx) => {
    await tx.role.update({ where: { id }, data: { ...(payload.name ? { name: payload.name.trim() } : {}) } });
    if (payload.permissionIds) {
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (payload.permissionIds.length) {
        await tx.rolePermission.createMany({ data: payload.permissionIds.map((permissionId) => ({ roleId: id, permissionId })) });
      }
    }
    });
  } catch (error) {
    translateUniqueConflict(error, "Role name");
  }
  return getRole(id);
};

const deleteRole = async (id: string) => {
  const role = await prisma.role.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!role) throw new AppError(404, "Role not found");
  if (reservedRoles.has(role.name)) throw new AppError(403, `The ${role.name} role is reserved`);
  await prisma.role.delete({ where: { id } });
  return { id: role.id, name: role.name };
};

const listPermissions = async (filters: { module?: string | undefined; search?: string | undefined } = {}) => prisma.permission.findMany({
  where: {
    NOT: { name: legacyDefaultsCleanupMarker },
    ...(filters.module ? { module: filters.module } : {}),
    ...(filters.search ? { OR: [
      { name: { contains: filters.search } },
      { module: { contains: filters.search } },
    ] } : {}),
  },
  orderBy: [{ module: "asc" }, { name: "asc" }],
});

const createPermission = async (payload: { name: string; module: string }) => {
  const module = payload.module.trim().toLowerCase();
  const rawName = payload.name.trim();
  const action = rawName.startsWith(`${module}.`) ? rawName.slice(module.length + 1) : rawName;
  try {
    return await prisma.permission.create({ data: { name: `${module}.${action}`, module } });
  } catch (error) {
    return translateUniqueConflict(error, "Permission name");
  }
};

const updatePermission = async (id: string, payload: { name?: string | undefined; module?: string | undefined }) => {
  const existing = await prisma.permission.findUnique({ where: { id }, select: { id: true, module: true, name: true } });
  if (!existing) throw new AppError(404, "Permission not found");
  const module = payload.module?.trim().toLowerCase() || existing.module;
  const rawName = payload.name?.trim();
  const action = rawName
    ? rawName.startsWith(`${module}.`) ? rawName.slice(module.length + 1) : rawName.startsWith(`${existing.module}.`) ? rawName.slice(existing.module.length + 1) : rawName
    : existing.name.split(".").at(-1)!;
  try {
    return await prisma.permission.update({
      where: { id },
      data: {
        ...(payload.name || payload.module ? { name: `${module}.${action}` } : {}),
        ...(payload.module ? { module } : {}),
      },
    });
  } catch (error) {
    return translateUniqueConflict(error, "Permission name");
  }
};

const deletePermission = async (id: string) => {
  const permission = await prisma.permission.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!permission) throw new AppError(404, "Permission not found");
  await prisma.permission.delete({ where: { id } });
  return permission;
};

const assignUserRoles = async (userId: string, roleIds: string[], actorEmail: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
  if (!user) throw new AppError(404, "User not found");
  if (user.email.toLowerCase() === SUPER_ADMIN_EMAIL && !roleIds.length) {
    throw new AppError(400, "The super admin must keep at least one role");
  }
  const roles = await ensureRoleIdsExist(roleIds);
  if (user.email.toLowerCase() === SUPER_ADMIN_EMAIL && !roles.some((role) => role.name === "SUPER_ADMIN")) {
    throw new AppError(400, "The super admin must keep the SUPER_ADMIN role");
  }
  if (roles.some((role) => role.name === "SUPER_ADMIN") && user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
    throw new AppError(403, "The SUPER_ADMIN role cannot be assigned to another user");
  }
  await prisma.$transaction(async (tx) => {
    await tx.userRole.deleteMany({ where: { userId } });
    if (roleIds.length) await tx.userRole.createMany({ data: roleIds.map((roleId) => ({ userId, roleId })) });
    if (user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
      await tx.user.update({ where: { id: userId }, data: { type: "USER" } });
    }
  });
  return getUserRoles(userId);
};

const getUserRoles = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });
  if (!user) throw new AppError(404, "User not found");
  return user.roles.map(({ role }) => ({
    id: role.id,
    name: role.name,
    permissions: role.permissions.map(({ permission }) => permission),
  }));
};

export const RbacService = {
  bootstrapDefaults,
  listRoles, getRole, createRole, updateRole, deleteRole,
  listPermissions, createPermission, updatePermission, deletePermission,
  assignUserRoles, getUserRoles,
};
