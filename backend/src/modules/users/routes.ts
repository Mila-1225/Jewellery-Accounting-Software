import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";
import { DEFAULT_ROLE_PERMISSIONS, ALL_PERMISSIONS, Permission } from "../../utils/permissions";

const router = Router();

router.use(authenticate);

router.get("/", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        permissions: true,
        isActive: true,
        branchId: true,
        createdAt: true,
      },
    });
    res.json(users.map(u => ({
      ...u,
      permissions: JSON.parse(u.permissions || "[]"),
    })));
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.post("/", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, password, role, branchId, permissions } = req.body;

    if (!name || !email || !password || !role) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const finalPermissions: Permission[] = role === "ADMIN"
      ? ALL_PERMISSIONS
      : (permissions && Array.isArray(permissions) ? permissions : DEFAULT_ROLE_PERMISSIONS[role] || []);

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        permissions: JSON.stringify(finalPermissions),
        branchId,
        companyId: (await prisma.company.findFirst())!.id,
      },
      select: { id: true, name: true, email: true, role: true, permissions: true },
    });

    res.status(201).json({
      ...user,
      permissions: JSON.parse(user.permissions),
    });
  } catch (error: any) {
    if (error?.code === "P2002") {
      res.status(409).json({ error: "Email already exists" });
      return;
    }
    res.status(500).json({ error: "Failed to create user" });
  }
});

router.put("/:id", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, role, branchId, isActive, permissions } = req.body;

    const updateData: any = { name, email, role, branchId, isActive };

    if (role === "ADMIN") {
      updateData.permissions = JSON.stringify(ALL_PERMISSIONS);
    } else if (permissions !== undefined && Array.isArray(permissions)) {
      updateData.permissions = JSON.stringify(permissions);
    } else if (role) {
      updateData.permissions = JSON.stringify(DEFAULT_ROLE_PERMISSIONS[role] || []);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, permissions: true, isActive: true },
    });
    res.json({
      ...user,
      permissions: JSON.parse(user.permissions),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }
});

router.delete("/:id", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    res.json({ message: "User deactivated" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

// Get all available permissions (for the admin UI)
router.get("/permissions", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  res.json({
    allPermissions: ALL_PERMISSIONS,
    defaultRolePermissions: DEFAULT_ROLE_PERMISSIONS,
  });
});

export default router;
