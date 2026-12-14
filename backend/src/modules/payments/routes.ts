import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// List simulations
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const { status, method } = req.query;
    const where: any = {};
    if (status) where.status = status;
    if (method) where.paymentMethod = method;
    const payments = await prisma.paymentSimulation.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch payments" });
  }
});

// Create payment simulation
router.post("/", authorize("ADMIN", "MANAGER", "CASHIER"), async (req: AuthRequest, res: Response) => {
  try {
    const { amount, paymentMethod, customerName, invoiceRef, upiId, cardLast4, bankName, emiMonths, emiRate, notes } = req.body;

    let emiMonthly = 0;
    if (paymentMethod === "EMI" && emiMonths && emiRate) {
      const r = Number(emiRate) / 100 / 12;
      const n = Number(emiMonths);
      const p = Number(amount);
      emiMonthly = p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    }

    const payment = await prisma.paymentSimulation.create({
      data: {
        amount, paymentMethod, customerName, invoiceRef, upiId, cardLast4, bankName,
        emiMonths: emiMonths ? Number(emiMonths) : null,
        emiRate: emiRate ? Number(emiRate) : null,
        emiMonthly: emiMonthly || null,
        notes, status: "PENDING",
      },
    });

    // Simulate async processing
    setTimeout(async () => {
      const rand = Math.random();
      const newStatus = rand > 0.1 ? "SUCCESS" : "FAILED";
      const failureReason = newStatus === "FAILED" ? "Simulated failure: Insufficient funds / Network timeout" : null;
      await prisma.paymentSimulation.update({
        where: { id: payment.id },
        data: { status: newStatus as any, completedAt: new Date(), failureReason },
      });
    }, 2000 + Math.random() * 3000);

    res.status(201).json({ ...payment, status: "PROCESSING", message: "Payment simulation started. Poll for status." });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to create simulation" });
  }
});

// Check status
router.get("/:id/status", async (req: AuthRequest, res: Response) => {
  try {
    const payment = await prisma.paymentSimulation.findUnique({ where: { id: req.params.id } });
    if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
    res.json({ id: payment.id, status: payment.status, completedAt: payment.completedAt, failureReason: payment.failureReason });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch status" });
  }
});

// Refund simulation
router.post("/:id/refund", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const payment = await prisma.paymentSimulation.findUnique({ where: { id: req.params.id } });
    if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
    if (payment.status !== "SUCCESS") { res.status(400).json({ error: "Can only refund successful payments" }); return; }
    const updated = await prisma.paymentSimulation.update({
      where: { id: req.params.id },
      data: { status: "REFUNDED" as any, notes: `Refunded at ${new Date().toISOString()}` },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to refund" });
  }
});

// Stats
router.get("/stats/overview", async (req: AuthRequest, res: Response) => {
  try {
    const total = await prisma.paymentSimulation.count();
    const success = await prisma.paymentSimulation.count({ where: { status: "SUCCESS" } });
    const failed = await prisma.paymentSimulation.count({ where: { status: "FAILED" } });
    const refunded = await prisma.paymentSimulation.count({ where: { status: "REFUNDED" } });
    const totalAmount = await prisma.paymentSimulation.aggregate({ where: { status: "SUCCESS" }, _sum: { amount: true } });

    const byMethod = await prisma.paymentSimulation.groupBy({
      by: ["paymentMethod"],
      _count: true,
      _sum: { amount: true },
    });

    res.json({ total, success, failed, refunded, totalAmount: totalAmount._sum.amount || 0, byMethod });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
