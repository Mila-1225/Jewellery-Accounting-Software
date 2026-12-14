import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// Customer ledger
router.get("/ledger/:customerId", async (req: AuthRequest, res: Response) => {
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: { customerId: req.params.customerId },
      orderBy: { entryDate: "desc" },
      include: { createdBy: { select: { name: true } } },
    });

    let runningBalance = 0;
    const ledger = entries.map((entry) => {
      runningBalance += Number(entry.debitAmount) - Number(entry.creditAmount);
      return { ...entry, runningBalance };
    });

    res.json(ledger);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch ledger" });
  }
});

// Day book
router.get("/day-book", async (req: AuthRequest, res: Response) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date as string) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const branchId = req.user?.branchId;
    const where: any = {
      entryDate: { gte: targetDate, lt: nextDay },
    };
    if (branchId) where.branchId = branchId;

    const entries = await prisma.ledgerEntry.findMany({
      where,
      orderBy: { entryDate: "asc" },
      include: { customer: { select: { name: true } } },
    });

    const totalDebit = entries.reduce((sum, e) => sum + Number(e.debitAmount), 0);
    const totalCredit = entries.reduce((sum, e) => sum + Number(e.creditAmount), 0);

    res.json({ entries, totalDebit, totalCredit, date: targetDate });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch day book" });
  }
});

// Cash book
router.get("/cash-book", async (req: AuthRequest, res: Response) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date as string) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const branchId = req.user?.branchId;
    const where: any = {
      entryDate: { gte: targetDate, lt: nextDay },
    };
    if (branchId) where.branchId = branchId;

    const entries = await prisma.cashBookEntry.findMany({
      where,
      orderBy: { entryDate: "asc" },
    });

    const totalIn = entries
      .filter((e) => e.type === "IN")
      .reduce((sum, e) => sum + Number(e.amount), 0);
    const totalOut = entries
      .filter((e) => e.type === "OUT")
      .reduce((sum, e) => sum + Number(e.amount), 0);

    res.json({ entries, totalIn, totalOut, netCash: totalIn - totalOut });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch cash book" });
  }
});

// Sales summary (for reports)
router.get("/sales-summary", async (req: AuthRequest, res: Response) => {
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
      include: { items: { include: { inventory: true } } },
    });

    const totalSales = invoices.length;
    const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
    const totalGst = invoices.reduce((sum, inv) => sum + Number(inv.gstAmount), 0);
    const totalDiscount = invoices.reduce((sum, inv) => sum + Number(inv.discount), 0);
    const totalExchange = invoices.reduce((sum, inv) => sum + Number(inv.exchangeValue), 0);

    // Payment mode breakdown
    const paymentBreakdown = invoices.reduce((acc, inv) => {
      acc[inv.paymentMode] = (acc[inv.paymentMode] || 0) + Number(inv.amountPaid);
      return acc;
    }, {} as Record<string, number>);

    // Metal split
    const metalSplit = invoices.reduce(
      (acc, inv) => {
        const hasGold = inv.items?.some((i: any) => i.inventory?.metalType === "GOLD");
        const hasSilver = inv.items?.some((i: any) => i.inventory?.metalType === "SILVER");
        if (hasGold) acc.gold += Number(inv.totalAmount);
        if (hasSilver) acc.silver += Number(inv.totalAmount);
        return acc;
      },
      { gold: 0, silver: 0 }
    );

    res.json({
      totalSales,
      totalRevenue,
      totalGst,
      totalDiscount,
      totalExchange,
      paymentBreakdown,
      metalSplit,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch sales summary" });
  }
});

// GST Summary (GSTR-1 style)
router.get("/gst-summary", async (req: AuthRequest, res: Response) => {
  try {
    const { month, year } = req.query;
    const branchId = req.user?.branchId;

    const startDate = new Date(parseInt(year as string), parseInt(month as string) - 1, 1);
    const endDate = new Date(parseInt(year as string), parseInt(month as string), 0, 23, 59, 59);

    const where: any = {
      status: "COMPLETED",
      invoiceDate: { gte: startDate, lte: endDate },
    };
    if (branchId) where.branchId = branchId;

    const invoices = await prisma.invoice.findMany({
      where,
      include: { items: { include: { inventory: true } } },
    });

    // Group by HSN code
    const hsnSummary = invoices.reduce((acc, inv) => {
      for (const item of inv.items) {
        const hsn = item.inventory?.hsnCode || "UNKNOWN";
        if (!acc[hsn]) {
          acc[hsn] = { hsn, taxableValue: 0, cgst: 0, sgst: 0, igst: 0, count: 0 };
        }
        acc[hsn].taxableValue += Number(item.metalValue) + Number(item.makingCharge);
        acc[hsn].cgst += Number(inv.cgst) / inv.items.length;
        acc[hsn].sgst += Number(inv.sgst) / inv.items.length;
        acc[hsn].count += 1;
      }
      return acc;
    }, {} as Record<string, any>);

    const totalTaxable = invoices.reduce((sum, inv) => sum + Number(inv.subtotal) + Number(inv.makingCharges), 0);
    const totalCgst = invoices.reduce((sum, inv) => sum + Number(inv.cgst), 0);
    const totalSgst = invoices.reduce((sum, inv) => sum + Number(inv.sgst), 0);

    res.json({
      period: `${month}/${year}`,
      totalInvoices: invoices.length,
      totalTaxable,
      totalCgst,
      totalSgst,
      hsnSummary: Object.values(hsnSummary),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch GST summary" });
  }
});

// Expenses
router.get("/expenses", async (req: AuthRequest, res: Response) => {
  try {
    const { from, to, category } = req.query;
    const where: any = {};
    const branchId = req.user?.branchId;
    if (branchId) where.branchId = branchId;
    if (from || to) {
      where.expenseDate = {};
      if (from) where.expenseDate.gte = new Date(from as string);
      if (to) where.expenseDate.lte = new Date(to as string);
    }
    if (category) where.category = category;

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: "desc" },
      include: { createdBy: { select: { name: true } } },
    });

    const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    res.json({ expenses, total });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch expenses" });
  }
});

router.post("/expenses", authorize("ADMIN", "MANAGER", "ACCOUNTANT"), async (req: AuthRequest, res: Response) => {
  try {
    const { category, description, amount, paymentMode, reference } = req.body;
    const branchId = req.user!.branchId;

    const expense = await prisma.expense.create({
      data: {
        category,
        description,
        amount,
        paymentMode,
        reference,
        branchId: branchId!,
        createdById: req.user!.userId,
      },
    });

    // Cash book entry if cash payment
    if (paymentMode === "CASH") {
      await prisma.cashBookEntry.create({
        data: {
          branchId: branchId!,
          type: "OUT",
          amount,
          description: `Expense: ${category} - ${description}`,
          referenceType: "expense",
          referenceId: expense.id,
        },
      });
    }

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ error: "Failed to create expense" });
  }
});

// P&L Summary
router.get("/profit-loss", async (req: AuthRequest, res: Response) => {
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

    const invoices = await prisma.invoice.findMany({ where });

    const revenue = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);

    const expenseWhere: any = {};
    if (branchId) expenseWhere.branchId = branchId;
    if (from || to) {
      expenseWhere.expenseDate = {};
      if (from) expenseWhere.expenseDate.gte = new Date(from as string);
      if (to) expenseWhere.expenseDate.lte = new Date(to as string);
    }

    const expenses = await prisma.expense.findMany({ where: expenseWhere });
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

    const expensesByCategory = expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
      return acc;
    }, {} as Record<string, number>);

    const netProfit = revenue - totalExpenses;

    res.json({
      revenue,
      totalExpenses,
      expensesByCategory,
      netProfit,
      margin: revenue > 0 ? ((netProfit / revenue) * 100).toFixed(2) : "0",
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch P&L" });
  }
});

// Balance Sheet
router.get("/balance-sheet", async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.user?.branchId;

    // Inventory value (asset)
    const inventoryWhere: any = { isActive: true };
    if (branchId) inventoryWhere.branchId = branchId;
    const inventory = await prisma.inventory.findMany({ where: inventoryWhere });
    const inventoryValue = inventory.reduce((sum, item) => sum + Number(item.tagPrice) * item.quantity, 0);

    // Outstanding receivables (asset)
    const receivableWhere: any = { balanceDue: { gt: 0 } };
    if (branchId) receivableWhere.branchId = branchId;
    const outstandingInvoices = await prisma.invoice.findMany({ where: receivableWhere });
    const totalReceivables = outstandingInvoices.reduce((sum, inv) => sum + Number(inv.balanceDue), 0);

    // Cash in hand (from cash book)
    const cashWhere: any = {};
    if (branchId) cashWhere.branchId = branchId;
    const cashEntries = await prisma.cashBookEntry.findMany({ where: cashWhere });
    const cashInHand = cashEntries.reduce((sum, e) => sum + (e.type === "IN" ? Number(e.amount) : -Number(e.amount)), 0);

    // Total revenue (equity/contributed capital proxy)
    const invoiceWhere: any = { status: "COMPLETED" };
    if (branchId) invoiceWhere.branchId = branchId;
    const allInvoices = await prisma.invoice.findMany({ where: invoiceWhere });
    const totalRevenue = allInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);

    // Expenses
    const expenseWhere2: any = {};
    if (branchId) expenseWhere2.branchId = branchId;
    const allExpenses = await prisma.expense.findMany({ where: expenseWhere2 });
    const totalExpenses = allExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

    const retainedEarnings = totalRevenue - totalExpenses;

    // Liabilities (payables, schemes)
    const activeSchemes = await prisma.customerScheme.findMany({ where: { status: "ACTIVE" } });
    const schemeLiability = activeSchemes.reduce((sum, s) => sum + Number(s.maturityValue) - Number(s.totalPaid), 0);

    // GST liability
    const gstPaid = allInvoices.reduce((sum, inv) => sum + Number(inv.gstAmount), 0);

    const assets = {
      currentAssets: {
        cashInHand: Math.round(cashInHand * 100) / 100,
        accountsReceivable: Math.round(totalReceivables * 100) / 100,
        inventory: Math.round(inventoryValue * 100) / 100,
      },
      totalCurrentAssets: Math.round((cashInHand + totalReceivables + inventoryValue) * 100) / 100,
    };

    const liabilities = {
      currentLiabilities: {
        gstPayable: Math.round(gstPaid * 100) / 100,
        schemeLiability: Math.round(schemeLiability * 100) / 100,
      },
      totalCurrentLiabilities: Math.round((gstPaid + schemeLiability) * 100) / 100,
    };

    const equity = {
      retainedEarnings: Math.round(retainedEarnings * 100) / 100,
    };

    const totalEquity = equity.retainedEarnings;
    const totalLiabilities = liabilities.totalCurrentLiabilities;
    const totalAssets = assets.totalCurrentAssets;

    res.json({ assets, liabilities, equity, totalAssets, totalLiabilities, totalEquity, balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 1 });
  } catch (error) {
    res.status(500).json({ error: "Failed to generate balance sheet" });
  }
});

// General Ledger (all accounts)
router.get("/general-ledger", async (req: AuthRequest, res: Response) => {
  try {
    const { from, to, account } = req.query;
    const branchId = req.user?.branchId;

    const where: any = {};
    if (branchId) where.branchId = branchId;
    if (from || to) {
      where.entryDate = {};
      if (from) where.entryDate.gte = new Date(from as string);
      if (to) where.entryDate.lte = new Date(to as string);
    }

    const entries = await prisma.ledgerEntry.findMany({
      where,
      orderBy: { entryDate: "asc" },
      include: { customer: { select: { name: true } }, createdBy: { select: { name: true } } },
    });

    // Group by account type (referenceType)
    const accounts: Record<string, { entries: typeof entries; totalDebit: number; totalCredit: number; balance: number }> = {};
    for (const entry of entries) {
      const acct = entry.referenceType || "GENERAL";
      if (!accounts[acct]) accounts[acct] = { entries: [], totalDebit: 0, totalCredit: 0, balance: 0 };
      accounts[acct].entries.push(entry);
      accounts[acct].totalDebit += Number(entry.debitAmount);
      accounts[acct].totalCredit += Number(entry.creditAmount);
      accounts[acct].balance = accounts[acct].totalDebit - accounts[acct].totalCredit;
    }

    const totalDebit = entries.reduce((sum, e) => sum + Number(e.debitAmount), 0);
    const totalCredit = entries.reduce((sum, e) => sum + Number(e.creditAmount), 0);

    res.json({ entries, accounts, totalDebit, totalCredit, isBalanced: Math.abs(totalDebit - totalCredit) < 0.01 });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch general ledger" });
  }
});

export default router;
