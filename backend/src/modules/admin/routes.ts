import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);
router.use(authorize("ADMIN"));

// Company profile
router.get("/company", async (req: AuthRequest, res: Response) => {
  try {
    const company = await prisma.company.findFirst({
      include: { branches: true },
    });
    res.json(company);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch company" });
  }
});

router.put("/company", async (req: AuthRequest, res: Response) => {
  try {
    const company = await prisma.company.findFirst();
    if (!company) {
      res.status(404).json({ error: "No company found" });
      return;
    }
    const updated = await prisma.company.update({
      where: { id: company.id },
      data: req.body,
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to update company" });
  }
});

// Invoice series settings (stored as simple config)
router.get("/invoice-series", async (req: AuthRequest, res: Response) => {
  try {
    // Simple config approach - in production, use a settings table
    res.json({
      prefix: "INV",
      format: "INV-{YYYYMMDD}-{0001}",
      nextNumber: 1,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch invoice series" });
  }
});

// Tax settings
router.get("/tax-settings", async (req: AuthRequest, res: Response) => {
  try {
    res.json({
      goldGstRate: 3,
      silverGstRate: 3,
      gstType: "CGST_SGST", // or IGST
      cgstRate: 1.5,
      sgstRate: 1.5,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch tax settings" });
  }
});

// Database backup (export as JSON)
router.get("/backup", async (req: AuthRequest, res: Response) => {
  try {
    const [companies, branches, users, categories, inventories, invoices, invoiceItems, customers, rates, rateLogs, stockMovements, expenses, ledgerEntries, cashBookEntries, payments, schemes, installments] =
      await Promise.all([
        prisma.company.findMany(),
        prisma.branch.findMany(),
        prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, branchId: true, companyId: true, isActive: true, createdAt: true } }),
        prisma.category.findMany(),
        prisma.inventory.findMany(),
        prisma.invoice.findMany(),
        prisma.invoiceItem.findMany(),
        prisma.customer.findMany(),
        prisma.rateFixing.findMany(),
        prisma.rateChangeLog.findMany(),
        prisma.stockMovement.findMany(),
        prisma.expense.findMany(),
        prisma.ledgerEntry.findMany(),
        prisma.cashBookEntry.findMany(),
        prisma.payment.findMany(),
        prisma.customerScheme.findMany(),
        prisma.schemeInstallment.findMany(),
      ]);

    const backup = {
      timestamp: new Date().toISOString(),
      data: {
        companies, branches, users, categories, inventories,
        invoices, invoiceItems, customers, rates, rateLogs,
        stockMovements, expenses, ledgerEntries, cashBookEntries,
        payments, schemes, installments,
      },
    };

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="jwellry-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(backup);
  } catch (error) {
    res.status(500).json({ error: "Failed to create backup" });
  }
});

export default router;
