import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// Dashboard
router.get("/dashboard", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.user?.branchId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Today's sales
    const todayInvoices = await prisma.invoice.findMany({
      where: {
        invoiceDate: { gte: today, lt: tomorrow },
        status: "COMPLETED",
        ...(branchId ? { branchId } : {}),
      },
    });

    const todaySales = todayInvoices.length;
    const todayRevenue = todayInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
    const todayGst = todayInvoices.reduce((sum, inv) => sum + Number(inv.gstAmount), 0);

    // Stock valuation
    const inventoryWhere: any = { isActive: true };
    if (branchId) inventoryWhere.branchId = branchId;

    const items = await prisma.inventory.findMany({ where: inventoryWhere });

    const rates = await prisma.rateFixing.findMany({
      where: { date: today, isActive: true },
    });

    const goldRate = rates.find((r) => r.metalType === "GOLD");
    const silverRate = rates.find((r) => r.metalType === "SILVER");

    let stockValue = 0;
    let goldStockValue = 0;
    let silverStockValue = 0;

    for (const item of items) {
      const rate = item.metalType === "GOLD" ? goldRate : silverRate;
      if (!rate) continue;
      const ratePerGram = Number(rate.rate24KPerGram) * (Number(item.purityValue) / 999);
      const value = Number(item.netWeight) * ratePerGram * item.quantity;
      stockValue += value;
      if (item.metalType === "GOLD") goldStockValue += value;
      else silverStockValue += value;
    }

    // Low stock items
    const lowStockItems = await prisma.inventory.findMany({
      where: { ...inventoryWhere, quantity: { lte: 3 } },
      take: 10,
      orderBy: { quantity: "asc" },
    });

    // Last 30 days rate trend
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const rateTrend = await prisma.rateFixing.findMany({
      where: {
        date: { gte: thirtyDaysAgo },
        metalType: "GOLD",
        isActive: true,
        ...(branchId ? { branchId } : {}),
      },
      orderBy: { date: "asc" },
      select: { date: true, baseRatePer10g: true },
    });

    // Top selling items (last 30 days)
    const recentInvoices = await prisma.invoice.findMany({
      where: {
        invoiceDate: { gte: thirtyDaysAgo },
        status: "COMPLETED",
        ...(branchId ? { branchId } : {}),
      },
      include: { items: { include: { inventory: { select: { name: true, metalType: true } } } } },
    });

    const itemSales: Record<string, { name: string; count: number; revenue: number; metal: string }> = {};
    for (const inv of recentInvoices) {
      for (const item of inv.items) {
        const key = item.inventoryId;
        if (!itemSales[key]) {
          itemSales[key] = {
            name: item.inventory?.name || "Unknown",
            count: 0,
            revenue: 0,
            metal: item.inventory?.metalType || "OTHER",
          };
        }
        itemSales[key].count += item.quantity;
        itemSales[key].revenue += Number(item.itemTotal);
      }
    }

    const topSelling = Object.values(itemSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Pending payments
    const pendingPayments = await prisma.invoice.aggregate({
      where: {
        balanceDue: { gt: 0 },
        status: "COMPLETED",
        ...(branchId ? { branchId } : {}),
      },
      _sum: { balanceDue: true },
      _count: true,
    });

    res.json({
      today: {
        sales: todaySales,
        revenue: todayRevenue,
        gst: todayGst,
      },
      stock: {
        totalValue: Math.round(stockValue * 100) / 100,
        goldValue: Math.round(goldStockValue * 100) / 100,
        silverValue: Math.round(silverStockValue * 100) / 100,
        itemCount: items.length,
        goldRate: goldRate?.baseRatePer10g || 0,
        silverRate: silverRate?.baseRatePer10g || 0,
      },
      lowStockItems,
      rateTrend,
      topSelling,
      pendingPayments: {
        count: pendingPayments._count,
        total: Number(pendingPayments._sum.balanceDue || 0),
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard" });
  }
});

// Sales register
router.get("/sales-register", async (req: AuthRequest, res: Response) => {
  try {
    const { from, to } = req.query;
    const branchId = req.user?.branchId;

    const where: any = { status: "COMPLETED" };
    if (branchId) where.branchId = branchId;
    if (from || to) {
      where.invoiceDate = {};
      if (from) where.invoiceDate.gte = new Date(from as string);
      if (to) where.invoiceDate.lte = new Date(to as string);
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: { items: true, customer: { select: { name: true } } },
      orderBy: { invoiceDate: "asc" },
    });

    const summary = {
      totalInvoices: invoices.length,
      totalAmount: invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0),
      totalGst: invoices.reduce((sum, inv) => sum + Number(inv.gstAmount), 0),
      totalDiscount: invoices.reduce((sum, inv) => sum + Number(inv.discount), 0),
    };

    res.json({ invoices, summary });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch sales register" });
  }
});

// Stock aging report
router.get("/stock-aging", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.user?.branchId;
    const where: any = { isActive: true };
    if (branchId) where.branchId = branchId;

    const items = await prisma.inventory.findMany({
      where,
      orderBy: { createdAt: "asc" },
      include: { category: true },
    });

    const now = new Date();
    const aging = items.map((item) => {
      const ageDays = Math.floor((now.getTime() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      let ageBucket: string;
      if (ageDays <= 30) ageBucket = "0-30 days";
      else if (ageDays <= 90) ageBucket = "31-90 days";
      else if (ageDays <= 180) ageBucket = "91-180 days";
      else ageBucket = "180+ days";

      return {
        id: item.id,
        name: item.name,
        itemCode: item.itemCode,
        category: item.category.name,
        metalType: item.metalType,
        quantity: item.quantity,
        ageDays,
        ageBucket,
        createdAt: item.createdAt,
      };
    });

    const buckets = aging.reduce((acc, item) => {
      acc[item.ageBucket] = (acc[item.ageBucket] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({ items: aging, buckets });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch stock aging" });
  }
});

export default router;
