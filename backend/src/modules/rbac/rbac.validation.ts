import { z } from "zod";
import { AppError } from "../../utility/AppError";

const idList = z.array(z.string().trim().min(1)).max(100).refine((ids) => new Set(ids).size === ids.length, "IDs must be unique");
const roleName = z.string().trim().min(2).max(80);
const permissionName = z.string().trim().min(2).max(100);

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError(400, result.error.issues.map((issue) => issue.message).join(", "));
  return result.data;
};

export const parseCreateRole = (value: unknown) => parse(z.object({
  name: roleName,
  permissionIds: idList.optional(),
}), value);

export const parseUpdateRole = (value: unknown) => parse(z.object({
  name: roleName.optional(),
  permissionIds: idList.optional(),
}).refine((payload) => Object.keys(payload).length > 0, "At least one field is required"), value);

export const parseCreatePermission = (value: unknown) => parse(z.object({
  name: permissionName,
  module: z.string().trim().min(2).max(80),
}), value);

export const parseUpdatePermission = (value: unknown) => parse(z.object({
  name: permissionName.optional(),
  module: z.string().trim().min(2).max(80).optional(),
}).refine((payload) => Object.keys(payload).length > 0, "At least one field is required"), value);

export const parseAssignRoles = (value: unknown) => parse(z.object({ roleIds: idList }), value);

export const parsePermissionQuery = (value: unknown) => parse(z.object({
  module: z.string().trim().optional(),
  search: z.string().trim().optional(),
}), value);
