import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// List employees
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const { status, department, search } = req.query;
    const where: any = {};
    if (status) where.status = status;
    if (department) where.department = department;
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: "insensitive" } },
        { employeeCode: { contains: search as string, mode: "insensitive" } },
        { designation: { contains: search as string, mode: "insensitive" } },
      ];
    }
    const employees = await prisma.employee.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { branch: { select: { name: true } } },
    });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch employees" });
  }
});

// Get single employee
router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: req.params.id },
      include: {
        branch: { select: { name: true } },
        attendance: { orderBy: { date: "desc" }, take: 30 },
        salaryPayments: { orderBy: { createdAt: "desc" }, take: 12 },
      },
    });
    if (!employee) { res.status(404).json({ error: "Employee not found" }); return; }
    res.json(employee);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch employee" });
  }
});

// Create employee
router.post("/", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, phone, email, address, dateOfBirth, dateOfJoining, designation, department, salary, aadhaarNumber, panNumber, bankAccountNo, bankName, ifscCode } = req.body;
    const branchId = req.user!.branchId;

    const count = await prisma.employee.count();
    const employeeCode = `EMP-${String(count + 1).padStart(4, "0")}`;

    const employee = await prisma.employee.create({
      data: {
        employeeCode, name, phone, email, address, dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        dateOfJoining: new Date(dateOfJoining), designation, department, salary,
        aadhaarNumber, panNumber, bankAccountNo, bankName, ifscCode,
        branchId: branchId!,
      },
    });
    res.status(201).json(employee);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to create employee" });
  }
});

// Update employee
router.put("/:id", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const employee = await prisma.employee.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(employee);
  } catch (error) {
    res.status(500).json({ error: "Failed to update employee" });
  }
});

// Attendance
router.post("/attendance", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, date, checkIn, checkOut, status, overtime, notes } = req.body;
    const attendance = await prisma.attendance.upsert({
      where: { employeeId_date: { employeeId, date: new Date(date) } },
      update: { checkIn: checkIn ? new Date(checkIn) : null, checkOut: checkOut ? new Date(checkOut) : null, status, overtime, notes },
      create: { employeeId, date: new Date(date), checkIn: checkIn ? new Date(checkIn) : null, checkOut: checkOut ? new Date(checkOut) : null, status, overtime, notes },
    });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ error: "Failed to save attendance" });
  }
});

// Mark bulk attendance
router.post("/attendance/bulk", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const { date, records } = req.body; // records: [{ employeeId, status, checkIn?, checkOut? }]
    const results = await Promise.all(
      records.map((r: any) =>
        prisma.attendance.upsert({
          where: { employeeId_date: { employeeId: r.employeeId, date: new Date(date) } },
          update: { status: r.status, checkIn: r.checkIn ? new Date(r.checkIn) : null, checkOut: r.checkOut ? new Date(r.checkOut) : null },
          create: { employeeId: r.employeeId, date: new Date(date), status: r.status, checkIn: r.checkIn ? new Date(r.checkIn) : null, checkOut: r.checkOut ? new Date(r.checkOut) : null },
        })
      )
    );
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: "Failed to save attendance" });
  }
});

// Salary payment
router.post("/salary", authorize("ADMIN"), async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, month, year, basicSalary, deductions, bonus, paymentMode, notes } = req.body;
    const netPayable = Number(basicSalary) - Number(deductions || 0) + Number(bonus || 0);

    const payment = await prisma.salaryPayment.create({
      data: {
        employeeId, month, year, basicSalary, deductions: deductions || 0, bonus: bonus || 0, netPayable,
        paymentMode: paymentMode || "BANK_TRANSFER", notes, paidDate: new Date(),
        status: "PAID",
      },
    });
    res.status(201).json(payment);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to process salary" });
  }
});

// Employee stats
router.get("/stats/overview", async (req: AuthRequest, res: Response) => {
  try {
    const total = await prisma.employee.count();
    const active = await prisma.employee.count({ where: { status: "ACTIVE" } });
    const onLeave = await prisma.employee.count({ where: { status: "ON_LEAVE" } });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const presentToday = await prisma.attendance.count({
      where: { date: today, status: { in: ["PRESENT", "LATE"] } },
    });

    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const salaryPaid = await prisma.salaryPayment.aggregate({
      where: { status: "PAID", paidDate: { gte: thisMonth } },
      _sum: { netPayable: true },
    });

    res.json({ total, active, onLeave, presentToday, salaryPaidThisMonth: salaryPaid._sum.netPayable || 0 });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
