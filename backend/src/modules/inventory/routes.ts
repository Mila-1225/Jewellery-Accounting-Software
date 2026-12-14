import { Router, Response } from "express";
import { z } from "zod";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

const inventorySchema = z.object({
  itemCode: z.string().min(1),
  barcode: z.string().optional(),
  huid: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  stockType: z.enum(["PIECE", "BY_WEIGHT"]).default("PIECE"),
  metalType: z.enum(["GOLD", "SILVER", "PLATINUM", "OTHER"]),
  purity: z.enum(["K24_999", "K22_916", "K18_750", "K14_585", "OTHER"]),
  purityValue: z.number().min(0).max(999),
  grossWeight: z.number().positive(),
  netWeight: z.number().positive(),
  stoneWeight: z.number().default(0),
  stoneType: z.string().optional(),
  stonePrice: z.number().default(0),
  makingChargePerGram: z.number().default(0),
  makingChargeFixed: z.number().default(0),
  makingChargeType: z.string().default("per_gram"),
  makingChargePct: z.number().default(0),
  wastagePercent: z.number().default(0),
  hsnCode: z.string().optional(),
  tagPrice: z.number().default(0),
  quantity: z.number().int().default(1),
  minStock: z.number().int().default(1),
  categoryId: z.string(),
  branchId: z.string().optional(),
});

// List all inventory items
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const { metalType, category, branchId, lowStock, search, page = "1", limit = "50" } = req.query;

    const where: any = { isActive: true };

    if (metalType) where.metalType = metalType;
    if (category) where.categoryId = category;
    if (branchId) where.branchId = branchId;
    else if (req.user?.branchId) where.branchId = req.user.branchId;

    if (lowStock === "true") {
      where.quantity = { lte: prisma.inventory.fields?.minStock || 1 };
    }

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: "insensitive" } },
        { itemCode: { contains: search as string, mode: "insensitive" } },
        { barcode: { contains: search as string, mode: "insensitive" } },
      ];
    }

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [items, total] = await Promise.all([
      prisma.inventory.findMany({
        where,
        include: { category: true, branch: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.inventory.count({ where }),
    ]);

    res.json({ items, total, page: parseInt(page as string), limit: parseInt(limit as string) });
  } catch (error) {
    console.error("Inventory list error:", error);
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

// Get single item
router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.inventory.findUnique({
      where: { id: req.params.id },
      include: { category: true, branch: true, stockMovements: { orderBy: { createdAt: "desc" }, take: 10 } },
    });
    if (!item) {
      res.status(404).json({ error: "Item not found" });
      return;
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch item" });
  }
});

// Create inventory item
router.post("/", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = inventorySchema.parse(req.body);
    const branchId = parsed.branchId || req.user!.branchId;

    if (!branchId) {
      res.status(400).json({ error: "Branch ID required" });
      return;
    }

    const item = await prisma.inventory.create({
      data: { ...parsed, branchId },
      include: { category: true },
    });

    res.status(201).json(item);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation error", details: error.errors });
      return;
    }
    if ((error as any)?.code === "P2002") {
      res.status(409).json({ error: "Item code already exists" });
      return;
    }
    res.status(500).json({ error: "Failed to create item" });
  }
});

// Update inventory item
router.put("/:id", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const item = await prisma.inventory.update({
      where: { id: req.params.id },
      data: req.body,
      include: { category: true },
    });
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: "Failed to update item" });
  }
});

// Soft delete
router.delete("/:id", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.inventory.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    res.json({ message: "Item deactivated" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete item" });
  }
});

// Stock valuation (real-time based on current rate)
router.get("/valuation/total", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.user?.branchId;
    const where: any = { isActive: true };
    if (branchId) where.branchId = branchId;

    const items = await prisma.inventory.findMany({ where });

    // Get today's rates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const rates = await prisma.rateFixing.findMany({
      where: { date: today, isActive: true },
    });

    const goldRate = rates.find((r) => r.metalType === "GOLD");
    const silverRate = rates.find((r) => r.metalType === "SILVER");

    let totalValue = 0;
    let goldValue = 0;
    let silverValue = 0;

    for (const item of items) {
      const rate = item.metalType === "GOLD" ? goldRate : silverRate;
      if (!rate) continue;

      const ratePerGram = Number(rate.rate24KPerGram) * (Number(item.purityValue) / 999);
      const metalValue = Number(item.netWeight) * ratePerGram * item.quantity;
      const makingCharge = item.makingChargeType === "per_gram"
        ? Number(item.makingChargePerGram) * Number(item.netWeight) * item.quantity
        : Number(item.makingChargeFixed) * item.quantity;
      const itemValue = metalValue + makingCharge + Number(item.stonePrice) * item.quantity;

      totalValue += itemValue;
      if (item.metalType === "GOLD") goldValue += itemValue;
      else silverValue += itemValue;
    }

    res.json({
      totalValue: Math.round(totalValue * 100) / 100,
      goldValue: Math.round(goldValue * 100) / 100,
      silverValue: Math.round(silverValue * 100) / 100,
      itemCount: items.length,
      goldRatePer10g: goldRate?.baseRatePer10g || 0,
      silverRatePer10g: silverRate?.baseRatePer10g || 0,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to calculate valuation" });
  }
});

// Stock movement tracking
router.post("/stock-movement", authorize("ADMIN", "MANAGER", "CASHIER"), async (req: AuthRequest, res: Response) => {
  try {
    const { inventoryId, transactionType, quantity, weight, rateAtTime, reference, notes, toBranchId, karigarName } = req.body;

    const item = await prisma.inventory.findUnique({ where: { id: inventoryId } });
    if (!item) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    const totalValue = Number(rateAtTime) * Number(weight || item.netWeight) * quantity;

    const movement = await prisma.stockMovement.create({
      data: {
        inventoryId,
        branchId: req.user!.branchId!,
        transactionType,
        quantity,
        weight: weight || item.netWeight,
        rateAtTime,
        totalValue,
        reference,
        notes,
        fromBranchId: transactionType === "STOCK_TRANSFER" ? req.user!.branchId : undefined,
        toBranchId,
        karigarName,
      },
    });

    // Update inventory quantity
    const qtyChange = ["SALE", "RETURN", "PURCHASE", "MANUFACTURING"].includes(transactionType)
      ? transactionType === "SALE" ? -quantity : quantity
      : 0;

    if (qtyChange !== 0) {
      await prisma.inventory.update({
        where: { id: inventoryId },
        data: { quantity: { increment: qtyChange } },
      });
    }

    res.status(201).json(movement);
  } catch (error) {
    res.status(500).json({ error: "Failed to record stock movement" });
  }
});

// Categories
router.get("/categories/all", async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.post("/categories", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;
    const category = await prisma.category.create({ data: { name, description } });
    res.status(201).json(category);
  } catch (error) {
    if ((error as any)?.code === "P2002") {
      res.status(409).json({ error: "Category already exists" });
      return;
    }
    res.status(500).json({ error: "Failed to create category" });
  }
});

export default router;
