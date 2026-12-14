import { Router, Response } from "express";
import { z } from "zod";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

const customerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  panNumber: z.string().optional(),
  aadhaarNumber: z.string().optional(),
  gstin: z.string().optional(),
  isVip: z.boolean().default(false),
});

// List customers
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const { search, page = "1", limit = "50" } = req.query;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: "insensitive" } },
        { phone: { contains: search as string } },
        { email: { contains: search as string, mode: "insensitive" } },
      ];
    }

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy: { name: "asc" },
        skip,
        take: parseInt(limit as string),
        include: { _count: { select: { invoices: true, schemes: true } } },
      }),
      prisma.customer.count({ where }),
    ]);

    res.json({ customers, total });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch customers" });
  }
});

// Get customer by ID
router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        invoices: { orderBy: { invoiceDate: "desc" }, take: 10 },
        schemes: { include: { installments: true } },
        _count: { select: { invoices: true } },
      },
    });
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }
    res.json(customer);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch customer" });
  }
});

// Create customer
router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const parsed = customerSchema.parse(req.body);
    const customer = await prisma.customer.create({ data: parsed });
    res.status(201).json(customer);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation error", details: error.errors });
      return;
    }
    res.status(500).json({ error: "Failed to create customer" });
  }
});

// Update customer
router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ error: "Failed to update customer" });
  }
});

// ─── Gold Savings Schemes ────────────────────────────────────────

// Create scheme
router.post("/schemes", authorize("ADMIN", "MANAGER", "CASHIER"), async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, schemeName, monthlyAmount, duration, startDate } = req.body;

    const maturityDate = new Date(startDate);
    maturityDate.setMonth(maturityDate.getMonth() + duration);

    const scheme = await prisma.customerScheme.create({
      data: {
        customerId,
        schemeName,
        monthlyAmount,
        duration,
        startDate: new Date(startDate),
        maturityDate,
      },
    });

    res.status(201).json(scheme);
  } catch (error) {
    res.status(500).json({ error: "Failed to create scheme" });
  }
});

// Get customer's schemes
router.get("/:customerId/schemes", async (req: AuthRequest, res: Response) => {
  try {
    const schemes = await prisma.customerScheme.findMany({
      where: { customerId: req.params.customerId },
      include: { installments: { orderBy: { installmentNo: "asc" } } },
    });
    res.json(schemes);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch schemes" });
  }
});

// Pay installment
router.post("/schemes/:schemeId/installment", authorize("ADMIN", "MANAGER", "CASHIER"), async (req: AuthRequest, res: Response) => {
  try {
    const { amount, rateAtPayment } = req.body;

    const scheme = await prisma.customerScheme.findUnique({
      where: { id: req.params.schemeId },
      include: { installments: true },
    });

    if (!scheme) {
      res.status(404).json({ error: "Scheme not found" });
      return;
    }

    const installmentNo = scheme.installments.length + 1;
    const weightEarned = rateAtPayment > 0 ? amount / rateAtPayment : 0;

    const installment = await prisma.schemeInstallment.create({
      data: {
        schemeId: scheme.id,
        installmentNo,
        amount,
        paidDate: new Date(),
        rateAtPayment,
        weightEarned,
      },
    });

    const totalPaid = Number(scheme.totalPaid) + amount;
    const maturityValue = totalPaid * (scheme.duration / (installmentNo || 1));

    await prisma.customerScheme.update({
      where: { id: scheme.id },
      data: {
        totalPaid,
        maturityValue,
        status: installmentNo >= scheme.duration ? "MATURED" : "ACTIVE",
      },
    });

    res.status(201).json(installment);
  } catch (error) {
    res.status(500).json({ error: "Failed to record installment" });
  }
});

export default router;
