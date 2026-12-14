import { Router, Response } from "express";
import { z } from "zod";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";
import { calculatePurityRates } from "../../utils/types";
import { cacheDel } from "../../config/redis";

const router = Router();
router.use(authenticate);

const rateSchema = z.object({
  metalType: z.enum(["GOLD", "SILVER", "PLATINUM", "OTHER"]),
  baseRatePer10g: z.number().positive(),
  rateSilverPerKg: z.number().optional(),
  branchId: z.string().optional(),
});

// Get today's rates
router.get("/today", async (req: AuthRequest, res: Response) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rates = await prisma.rateFixing.findMany({
      where: {
        date: today,
        isActive: true,
      },
      orderBy: { metalType: "asc" },
    });

    res.json(rates);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch rates" });
  }
});

// Get rate history
router.get("/history", async (req: AuthRequest, res: Response) => {
  try {
    const { metalType, from, to, limit = "30" } = req.query;

    const where: any = { isActive: true };
    if (metalType) where.metalType = metalType;
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from as string);
      if (to) where.date.lte = new Date(to as string);
    }

    const rates = await prisma.rateFixing.findMany({
      where,
      orderBy: { date: "desc" },
      take: parseInt(limit as string),
      include: { createdBy: { select: { name: true } } },
    });

    res.json(rates);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch rate history" });
  }
});

// Get rate for a specific date (used by billing to reference historical rates)
router.get("/by-date/:date", async (req: AuthRequest, res: Response) => {
  try {
    const date = new Date(req.params.date);
    date.setHours(0, 0, 0, 0);

    const rates = await prisma.rateFixing.findMany({
      where: { date, isActive: true },
    });

    res.json(rates);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch rate" });
  }
});

// Fix/publish today's rate
router.post("/", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = rateSchema.parse(req.body);
    const branchId = parsed.branchId || req.user!.branchId;

    if (!branchId) {
      res.status(400).json({ error: "Branch ID required" });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const purityRates = calculatePurityRates(parsed.baseRatePer10g);

    // Check if rate already exists today for this metal and branch
    const existing = await prisma.rateFixing.findUnique({
      where: {
        date_metalType_branchId: {
          date: today,
          metalType: parsed.metalType,
          branchId,
        },
      },
    });

    if (existing) {
      // Update existing rate and log the change
      const oldRate = existing.baseRatePer10g;

      const [updated, _log] = await prisma.$transaction([
        prisma.rateFixing.update({
          where: { id: existing.id },
          data: {
            baseRatePer10g: parsed.baseRatePer10g,
            ...purityRates,
            rateSilverPerKg: parsed.rateSilverPerKg,
          },
        }),
        prisma.rateChangeLog.create({
          data: {
            rateFixingId: existing.id,
            oldBaseRate: oldRate,
            newBaseRate: parsed.baseRatePer10g,
            changedById: req.user!.userId,
            reason: req.body.reason || "Rate updated",
          },
        }),
      ]);

      await cacheDel("rate:*");
      res.json(updated);
    } else {
      // Create new rate
      const rate = await prisma.rateFixing.create({
        data: {
          date: today,
          metalType: parsed.metalType,
          baseRatePer10g: parsed.baseRatePer10g,
          ...purityRates,
          rateSilverPerKg: parsed.rateSilverPerKg,
          branchId,
          createdById: req.user!.userId,
        },
      });

      await cacheDel("rate:*");
      res.status(201).json(rate);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation error", details: error.errors });
      return;
    }
    console.error("Rate creation error:", error);
    res.status(500).json({ error: "Failed to fix rate" });
  }
});

// Get change log for a rate
router.get("/change-log/:rateFixingId", async (req: AuthRequest, res: Response) => {
  try {
    const logs = await prisma.rateChangeLog.findMany({
      where: { rateFixingId: req.params.rateFixingId },
      include: { changedBy: { select: { name: true, email: true } } },
      orderBy: { changedAt: "desc" },
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch change log" });
  }
});

// Bulk fix rates for both gold and silver
router.post("/bulk", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const { rates, branchId } = req.body;
    const targetBranchId = branchId || req.user!.branchId;

    if (!targetBranchId) {
      res.status(400).json({ error: "Branch ID required" });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const results = [];

    for (const rate of rates) {
      const parsed = rateSchema.parse({ ...rate, branchId: targetBranchId });
      const purityRates = calculatePurityRates(parsed.baseRatePer10g);

      const existing = await prisma.rateFixing.findUnique({
        where: {
          date_metalType_branchId: {
            date: today,
            metalType: parsed.metalType,
            branchId: targetBranchId,
          },
        },
      });

      let result;
      if (existing) {
        result = await prisma.rateFixing.update({
          where: { id: existing.id },
          data: {
            baseRatePer10g: parsed.baseRatePer10g,
            ...purityRates,
            rateSilverPerKg: parsed.rateSilverPerKg,
          },
        });
        await prisma.rateChangeLog.create({
          data: {
            rateFixingId: existing.id,
            oldBaseRate: existing.baseRatePer10g,
            newBaseRate: parsed.baseRatePer10g,
            changedById: req.user!.userId,
          },
        });
      } else {
        result = await prisma.rateFixing.create({
          data: {
            date: today,
            metalType: parsed.metalType,
            baseRatePer10g: parsed.baseRatePer10g,
            ...purityRates,
            rateSilverPerKg: parsed.rateSilverPerKg,
            branchId: targetBranchId,
            createdById: req.user!.userId,
          },
        });
      }
      results.push(result);
    }

    await cacheDel("rate:*");
    res.json(results);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation error", details: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to bulk fix rates" });
  }
});

export default router;
