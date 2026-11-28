import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth";
import asyncHandler from "../../utility/asyncHandler";
import { AppError } from "../../utility/AppError";
import sendResponse from "../../utility/sendResponse";
import { RbacService } from "./rbac.service";
import {
  parseAssignRoles,
  parseCreatePermission,
  parseCreateRole,
  parsePermissionQuery,
  parseUpdatePermission,
  parseUpdateRole,
} from "./rbac.validation";

const param = (value: unknown) => typeof value === "string" && value.trim() ? value : undefined;

const requireParam = (value: unknown, label: string) => {
  const result = param(value);
  if (!result) throw new AppError(400, `${label} is required`);
  return result;
};

const listRoles = asyncHandler(async (_req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Roles fetched successfully", data: await RbacService.listRoles() });
});

const getRole = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Role fetched successfully", data: await RbacService.getRole(requireParam(req.params.id, "Role ID")) });
});

const createRole = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 201, { success: true, message: "Role created successfully", data: await RbacService.createRole(parseCreateRole(req.body)) });
});

const updateRole = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Role updated successfully", data: await RbacService.updateRole(requireParam(req.params.id, "Role ID"), parseUpdateRole(req.body)) });
});

const deleteRole = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Role deleted successfully", data: await RbacService.deleteRole(requireParam(req.params.id, "Role ID")) });
});

const listPermissions = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Permissions fetched successfully", data: await RbacService.listPermissions(parsePermissionQuery(req.query)) });
});

const createPermission = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 201, { success: true, message: "Permission created successfully", data: await RbacService.createPermission(parseCreatePermission(req.body)) });
});

const updatePermission = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Permission updated successfully", data: await RbacService.updatePermission(requireParam(req.params.id, "Permission ID"), parseUpdatePermission(req.body)) });
});

const deletePermission = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "Permission deleted successfully", data: await RbacService.deletePermission(requireParam(req.params.id, "Permission ID")) });
});

const getUserRoles = asyncHandler(async (req, res: Response) => {
  sendResponse(res, 200, { success: true, message: "User roles fetched successfully", data: await RbacService.getUserRoles(requireParam(req.params.userId, "User ID")) });
});

const assignUserRoles = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user?.email) throw new AppError(401, "Unauthorized");
  const { roleIds } = parseAssignRoles(req.body);
  sendResponse(res, 200, {
    success: true,
    message: "User roles updated successfully",
    data: await RbacService.assignUserRoles(requireParam(req.params.userId, "User ID"), roleIds, req.user.email),
  });
});

export const RbacController = {
  listRoles, getRole, createRole, updateRole, deleteRole,
  listPermissions, createPermission, updatePermission, deletePermission,
  getUserRoles, assignUserRoles,
};
