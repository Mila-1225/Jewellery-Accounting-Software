import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();

router.use(authenticate);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const branches = await prisma.branch.findMany({
      where: { isActive: true },
      include: { _count: { select: { inventories: true, invoices: true } } },
    });
    res.json(branches);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch branches" });
  }
});

router.post("/", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, address, phone } = req.body;
    const company = await prisma.company.findFirst();
    if (!company) {
      res.status(500).json({ error: "No company found" });
      return;
    }

    const branch = await prisma.branch.create({
      data: { name, code, address, phone, companyId: company.id },
    });
    res.status(201).json(branch);
  } catch (error: any) {
    if (error?.code === "P2002") {
      res.status(409).json({ error: "Branch code already exists" });
      return;
    }
    res.status(500).json({ error: "Failed to create branch" });
  }
});

router.put("/:id", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, phone, isActive } = req.body;
    const branch = await prisma.branch.update({
      where: { id: req.params.id },
      data: { name, address, phone, isActive },
    });
    res.json(branch);
  } catch (error) {
    res.status(500).json({ error: "Failed to update branch" });
  }
});

export default router;
