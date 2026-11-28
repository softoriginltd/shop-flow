import { Router } from "express";
import { authMiddleware, requirePermission } from "../../middleware/auth";
import { RbacController } from "./rbac.controller";

const router = Router();

router.use(authMiddleware);

router.get("/roles", requirePermission("roles.read"), RbacController.listRoles);
router.get("/roles/:id", requirePermission("roles.read"), RbacController.getRole);
router.post("/roles", requirePermission("roles.create"), RbacController.createRole);
router.patch("/roles/:id", requirePermission("roles.update"), RbacController.updateRole);
router.delete("/roles/:id", requirePermission("roles.delete"), RbacController.deleteRole);

router.get("/permissions", requirePermission("permissions.read"), RbacController.listPermissions);
router.post("/permissions", requirePermission("permissions.create"), RbacController.createPermission);
router.patch("/permissions/:id", requirePermission("permissions.update"), RbacController.updatePermission);
router.delete("/permissions/:id", requirePermission("permissions.delete"), RbacController.deletePermission);

router.get("/users/:userId/roles", requirePermission("users.read"), RbacController.getUserRoles);
router.put("/users/:userId/roles", requirePermission("users.assign"), RbacController.assignUserRoles);

export const RbacRoutes = router;
