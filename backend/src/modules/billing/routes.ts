import { Router, Response } from "express";
import { z } from "zod";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

const invoiceItemSchema = z.object({
  inventoryId: z.string(),
  quantity: z.number().int().positive().default(1),
  grossWeight: z.number().positive(),
  netWeight: z.number().positive(),
  stoneWeight: z.number().default(0),
  stonePrice: z.number().default(0),
  ratePerGram: z.number().positive(),
  makingCharge: z.number().default(0),
  makingChargeType: z.string().default("per_gram"),
  huid: z.string().optional(),
  hallmark: z.string().optional(),
});

const invoiceSchema = z.object({
  customerId: z.string().optional(),
  branchId: z.string().optional(),
  items: z.array(invoiceItemSchema).min(1),
  makingCharges: z.number().default(0),
  stoneCharges: z.number().default(0),
  discount: z.number().default(0),
  gstRate: z.number().default(3), // Gold GST 3%
  exchangeWeight: z.number().default(0),
  exchangePurity: z.string().optional(),
  exchangeRate: z.number().default(0),
  exchangeValue: z.number().default(0),
  paymentMode: z.enum(["CASH", "CARD", "UPI", "BANK_TRANSFER", "CHEQUE", "GOLD_SAVINGS_SCHEME"]),
  amountPaid: z.number().default(0),
  notes: z.string().optional(),
});

// Generate invoice number
async function generateInvoiceNumber(branchId: string): Promise<string> {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, "");
  const count = await prisma.invoice.count({
    where: {
      branchId,
      invoiceDate: {
        gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
        lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
      },
    },
  });
  return `INV-${dateStr}-${String(count + 1).padStart(4, "0")}`;
}

// Get latest rate for a metal type
async function getLatestRate(metalType: string, branchId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return prisma.rateFixing.findUnique({
    where: {
      date_metalType_branchId: {
        date: today,
        metalType: metalType as any,
        branchId,
      },
    },
  });
}

// Create invoice
router.post("/", authorize("ADMIN", "MANAGER", "CASHIER"), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = invoiceSchema.parse(req.body);
    const branchId = parsed.branchId || req.user!.branchId;

    if (!branchId) {
      res.status(400).json({ error: "Branch ID required" });
      return;
    }

    const invoiceNumber = await generateInvoiceNumber(branchId);

    // Calculate totals from items
    let subtotal = 0;
    let totalMakingCharges = 0;
    let totalStoneCharges = 0;

    const invoiceItems = parsed.items.map((item) => {
      const metalValue = Number(item.netWeight) * item.ratePerGram * item.quantity;
      const itemMakingCharge = item.makingChargeType === "per_gram"
        ? item.makingCharge * Number(item.netWeight) * item.quantity
        : item.makingCharge * item.quantity;
      const itemTotal = metalValue + itemMakingCharge + item.stonePrice * item.quantity;

      subtotal += metalValue;
      totalMakingCharges += itemMakingCharge;
      totalStoneCharges += item.stonePrice * item.quantity;

      return {
        inventoryId: item.inventoryId,
        quantity: item.quantity,
        grossWeight: item.grossWeight,
        netWeight: item.netWeight,
        stoneWeight: item.stoneWeight,
        stonePrice: item.stonePrice,
        ratePerGram: item.ratePerGram,
        metalValue,
        makingCharge: itemMakingCharge,
        makingChargeType: item.makingChargeType,
        itemTotal,
        huid: item.huid,
        hallmark: item.hallmark,
      };
    });

    // GST calculation
    const taxableAmount = subtotal + totalMakingCharges + totalStoneCharges - parsed.discount - parsed.exchangeValue;
    const gstAmount = Math.round(taxableAmount * parsed.gstRate) / 100;
    const cgst = Math.round(gstAmount / 2 * 100) / 100;
    const sgst = Math.round(gstAmount / 2 * 100) / 100;

    // Total with GST
    let totalAmount = taxableAmount + gstAmount;
    const roundOff = Math.round(totalAmount) - totalAmount;
    totalAmount = Math.round(totalAmount);

    const netPayable = totalAmount;
    const amountPaid = parsed.amountPaid || totalAmount;
    const balanceDue = totalAmount - amountPaid;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        branchId,
        customerId: parsed.customerId,
        createdById: req.user!.userId,
        subtotal,
        makingCharges: totalMakingCharges,
        stoneCharges: totalStoneCharges,
        discount: parsed.discount,
        gstAmount,
        cgst,
        sgst,
        roundOff,
        totalAmount,
        exchangeWeight: parsed.exchangeWeight,
        exchangePurity: parsed.exchangePurity,
        exchangeRate: parsed.exchangeRate,
        exchangeValue: parsed.exchangeValue,
        netPayable,
        paymentMode: parsed.paymentMode,
        amountPaid,
        balanceDue,
        notes: parsed.notes,
        items: { create: invoiceItems },
      },
      include: {
        items: { include: { inventory: true } },
        customer: true,
        branch: true,
        createdBy: { select: { name: true } },
      },
    });

    // Update inventory quantities
    for (const item of parsed.items) {
      await prisma.inventory.update({
        where: { id: item.inventoryId },
        data: { quantity: { decrement: item.quantity } },
      });

      // Record stock movement
      const itemRate = parsed.items.find((i) => i.inventoryId === item.inventoryId)?.ratePerGram || 0;
      await prisma.stockMovement.create({
        data: {
          inventoryId: item.inventoryId,
          branchId,
          transactionType: "SALE",
          quantity: item.quantity,
          weight: item.netWeight,
          rateAtTime: itemRate,
          totalValue: item.netWeight * itemRate * item.quantity,
          reference: invoiceNumber,
        },
      });
    }

    // Create ledger entry
    if (parsed.customerId) {
      await prisma.ledgerEntry.create({
        data: {
          customerId: parsed.customerId,
          branchId,
          createdById: req.user!.userId,
          invoiceId: invoice.id,
          description: `Sale - ${invoiceNumber}`,
          debitAmount: netPayable,
          creditAmount: amountPaid,
          balance: netPayable - amountPaid,
          referenceType: "invoice",
          referenceId: invoice.id,
        },
      });
    }

    // Record payment
    if (amountPaid > 0) {
      await prisma.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: amountPaid,
          paymentMode: parsed.paymentMode,
        },
      });
    }

    // Cash book entry
    if (parsed.paymentMode === "CASH" && amountPaid > 0) {
      await prisma.cashBookEntry.create({
        data: {
          branchId,
          type: "IN",
          amount: amountPaid,
          description: `Cash received - ${invoiceNumber}`,
          referenceType: "invoice",
          referenceId: invoice.id,
        },
      });
    }

    res.status(201).json(invoice);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Validation error", details: error.errors });
      return;
    }
    console.error("Invoice creation error:", error);
    res.status(500).json({ error: "Failed to create invoice" });
  }
});

// List invoices
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const { from, to, status, customerId, page = "1", limit = "20" } = req.query;

    const where: any = {};
    const branchId = req.user?.branchId;
    if (branchId) where.branchId = branchId;

    if (from || to) {
      where.invoiceDate = {};
      if (from) where.invoiceDate.gte = new Date(from as string);
      if (to) where.invoiceDate.lte = new Date(to as string);
    }
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: { customer: true, items: true, createdBy: { select: { name: true } } },
        orderBy: { invoiceDate: "desc" },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.invoice.count({ where }),
    ]);

    res.json({ invoices, total });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch invoices" });
  }
});

// Get invoice by ID
router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { inventory: true } },
        customer: true,
        payments: true,
        branch: true,
        createdBy: { select: { name: true } },
      },
    });
    if (!invoice) {
      res.status(404).json({ error: "Invoice not found" });
      return;
    }
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch invoice" });
  }
});

// Cancel invoice
router.patch("/:id/cancel", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });

    if (!invoice) {
      res.status(404).json({ error: "Invoice not found" });
      return;
    }

    if (invoice.status === "CANCELLED") {
      res.status(400).json({ error: "Invoice already cancelled" });
      return;
    }

    // Restore inventory quantities
    for (const item of invoice.items) {
      await prisma.inventory.update({
        where: { id: item.inventoryId },
        data: { quantity: { increment: item.quantity } },
      });
    }

    const updated = await prisma.invoice.update({
      where: { id: req.params.id },
      data: { status: "CANCELLED" },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to cancel invoice" });
  }
});

export default router;
