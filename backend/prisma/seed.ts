import { PrismaClient, MetalType, PurityType, Role, PaymentMode } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ALL_PERMISSIONS } from "../src/utils/permissions";

const prisma = new PrismaClient();

const ALL_PERMS_JSON = JSON.stringify(ALL_PERMISSIONS);
const MANAGER_PERMS_JSON = JSON.stringify([
  "dashboard:view", "rates:view", "inventory:view", "inventory:manage",
  "billing:view", "billing:manage", "customers:view", "customers:manage",
  "accounting:view", "employees:view", "employees:manage",
  "payments:view", "payments:manage", "reports:view",
]);
const CASHIER_PERMS_JSON = JSON.stringify([
  "rates:view", "inventory:view", "billing:view", "billing:manage",
  "customers:view", "customers:manage", "payments:view", "payments:manage",
]);
const ACCOUNTANT_PERMS_JSON = JSON.stringify([
  "rates:view", "inventory:view", "billing:view", "customers:view",
  "accounting:view", "accounting:manage",
]);

async function main() {
  console.log("Seeding database...");

  // Clear existing data (idempotent seeding)
  await prisma.schemeInstallment.deleteMany();
  await prisma.customerScheme.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.rateChangeLog.deleteMany();
  await prisma.rateFixing.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.cashBookEntry.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.category.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.salaryPayment.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.cameraAlert.deleteMany();
  await prisma.camera.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.company.deleteMany();
  console.log("Cleared existing data");

  // ─── Company ───────────────────────────────────────────────
  const company = await prisma.company.create({
    data: {
      name: "Kavin Jewellery",
      gstin: "27AAACP1234F1Z5",
      address: "123 Gold Market, Mumbai, Maharashtra 400001",
      phone: "+91 98765 43210",
      email: "info@kavinjewellery.com",
    },
  });
  console.log("Company created:", company.name);

  // ─── Branches ──────────────────────────────────────────────
  const branch1 = await prisma.branch.create({
    data: {
      name: "Main Branch - Mumbai",
      code: "MUM-001",
      address: "123 Gold Market, Mumbai",
      phone: "+91 98765 43210",
      companyId: company.id,
    },
  });

  const branch2 = await prisma.branch.create({
    data: {
      name: "Andheri Branch",
      code: "AND-002",
      address: "456 Link Road, Andheri West, Mumbai",
      phone: "+91 98765 43211",
      companyId: company.id,
    },
  });
  console.log("Branches created");

  // ─── Users ─────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const managerPassword = await bcrypt.hash("manager123", 10);
  const cashierPassword = await bcrypt.hash("cashier123", 10);

  await prisma.user.createMany({
    data: [
      {
        name: "Rajesh Sharma",
        email: "admin@kavinjewellery.com",
        password: hashedPassword,
        role: Role.ADMIN,
        permissions: ALL_PERMS_JSON,
        branchId: branch1.id,
        companyId: company.id,
      },
      {
        name: "Priya Patel",
        email: "manager@kavinjewellery.com",
        password: managerPassword,
        role: Role.MANAGER,
        permissions: MANAGER_PERMS_JSON,
        branchId: branch1.id,
        companyId: company.id,
      },
      {
        name: "Amit Kumar",
        email: "cashier@kavinjewellery.com",
        password: cashierPassword,
        role: Role.CASHIER,
        permissions: CASHIER_PERMS_JSON,
        branchId: branch1.id,
        companyId: company.id,
      },
      {
        name: "Suresh Gupta",
        email: "accountant@kavinjewellery.com",
        password: cashierPassword,
        role: Role.ACCOUNTANT,
        permissions: ACCOUNTANT_PERMS_JSON,
        branchId: branch1.id,
        companyId: company.id,
      },
    ],
  });
  console.log("Users created");

  // ─── Categories ────────────────────────────────────────────
  const categories = await Promise.all(
    ["Ring", "Chain", "Bangle", "Necklace", "Earring", "Pendant", "Bracelet", "Anklet", "Mangalsutra", "Watch"].map(
      (name) => prisma.category.create({ data: { name } })
    )
  );
  console.log("Categories created");

  // ─── Today's Rate ──────────────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const adminUser = await prisma.user.findFirst({ where: { role: Role.ADMIN } });

  // Gold rate: ₹6,350 per gram (24K) = ₹63,500 per 10g
  await prisma.rateFixing.create({
    data: {
      date: today,
      metalType: MetalType.GOLD,
      baseRatePer10g: 63500,
      rate24KPerGram: 6350,
      rate22KPerGram: 5816.6,
      rate18KPerGram: 4762.5,
      rate14KPerGram: 3714.75,
      branchId: branch1.id,
      createdById: adminUser!.id,
    },
  });

  // Silver rate: ₹78,000 per kg = ₹780 per 10g
  await prisma.rateFixing.create({
    data: {
      date: today,
      metalType: MetalType.SILVER,
      baseRatePer10g: 780,
      rate24KPerGram: 78,
      rate22KPerGram: 71.45,
      rate18KPerGram: 58.5,
      rate14KPerGram: 45.63,
      rateSilverPerKg: 78000,
      branchId: branch1.id,
      createdById: adminUser!.id,
    },
  });
  console.log("Today's rates created: Gold ₹63,500/10g, Silver ₹780/10g");

  // ─── Inventory Items ───────────────────────────────────────
  const inventoryItems = [
    // Gold Rings
    {
      itemCode: "G-RNG-001", name: "22K Gold Diamond Ring", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 8.5, netWeight: 7.2, stoneWeight: 1.0, stoneType: "Diamond",
      stonePrice: 12000, makingChargePerGram: 350, makingChargeType: "per_gram", hsnCode: "7113",
      tagPrice: 52000, quantity: 5, categoryId: categories[0].id, branchId: branch1.id,
    },
    {
      itemCode: "G-RNG-002", name: "24K Plain Gold Ring", metalType: MetalType.GOLD, purity: PurityType.K24_999,
      purityValue: 999, grossWeight: 6.0, netWeight: 5.8, makingChargeFixed: 800, makingChargeType: "fixed",
      hsnCode: "7113", tagPrice: 38000, quantity: 8, categoryId: categories[0].id, branchId: branch1.id,
    },
    {
      itemCode: "G-RNG-003", name: "18K Rose Gold Ring", metalType: MetalType.GOLD, purity: PurityType.K18_750,
      purityValue: 750, grossWeight: 5.0, netWeight: 4.8, makingChargePerGram: 400, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 22000, quantity: 10, categoryId: categories[0].id, branchId: branch1.id,
    },
    // Gold Chains
    {
      itemCode: "G-CHN-001", name: "22K Gold Chain 20inch", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 22.0, netWeight: 21.5, makingChargePerGram: 280, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 145000, quantity: 3, categoryId: categories[1].id, branchId: branch1.id,
    },
    {
      itemCode: "G-CHN-002", name: "22K Gold Chain 24inch Heavy", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 38.0, netWeight: 37.2, makingChargePerGram: 300, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 248000, quantity: 2, categoryId: categories[1].id, branchId: branch1.id,
    },
    // Gold Bangles
    {
      itemCode: "G-BNG-001", name: "22K Gold Bangle Pair", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 46.0, netWeight: 44.5, makingChargePerGram: 320, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 310000, quantity: 4, categoryId: categories[2].id, branchId: branch1.id,
    },
    {
      itemCode: "G-BNG-002", name: "18K Gold Bangle", metalType: MetalType.GOLD, purity: PurityType.K18_750,
      purityValue: 750, grossWeight: 18.0, netWeight: 17.5, makingChargePerGram: 350, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 92000, quantity: 6, categoryId: categories[2].id, branchId: branch1.id,
    },
    // Necklace
    {
      itemCode: "G-NKL-001", name: "22K Gold Necklace Set", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 52.0, netWeight: 50.0, stoneWeight: 2.0, stoneType: "Uncut Diamond",
      stonePrice: 25000, makingChargePerGram: 350, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 385000, quantity: 2, categoryId: categories[3].id, branchId: branch1.id,
    },
    // Earrings
    {
      itemCode: "G-EAR-001", name: "22K Gold Jhumka Earrings", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 14.0, netWeight: 13.2, stoneWeight: 0.5, stoneType: "Ruby",
      stonePrice: 8000, makingChargePerGram: 380, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 95000, quantity: 6, categoryId: categories[4].id, branchId: branch1.id,
    },
    // Mangalsutra
    {
      itemCode: "G-MNG-001", name: "22K Gold Mangalsutra", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 12.0, netWeight: 11.5, stonePrice: 3000, makingChargePerGram: 300,
      makingChargeType: "per_gram", hsnCode: "7113", tagPrice: 82000, quantity: 4, categoryId: categories[8].id, branchId: branch1.id,
    },
    // Silver Items
    {
      itemCode: "S-CHN-001", name: "925 Silver Chain 18inch", metalType: MetalType.SILVER, purity: PurityType.K22_916,
      purityValue: 925, grossWeight: 28.0, netWeight: 27.5, makingChargePerGram: 15, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 2800, quantity: 15, categoryId: categories[1].id, branchId: branch1.id,
    },
    {
      itemCode: "S-BNG-001", name: "Silver Bangle Set", metalType: MetalType.SILVER, purity: PurityType.K22_916,
      purityValue: 925, grossWeight: 60.0, netWeight: 58.0, makingChargePerGram: 12, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 5500, quantity: 10, categoryId: categories[2].id, branchId: branch1.id,
    },
    {
      itemCode: "S-RNG-001", name: "Silver Toe Ring Pair", metalType: MetalType.SILVER, purity: PurityType.K22_916,
      purityValue: 925, grossWeight: 8.0, netWeight: 7.8, makingChargeFixed: 150, makingChargeType: "fixed",
      hsnCode: "7113", tagPrice: 900, quantity: 20, categoryId: categories[0].id, branchId: branch1.id,
    },
    {
      itemCode: "S-PEN-001", name: "Silver Pendant with Chain", metalType: MetalType.SILVER, purity: PurityType.K22_916,
      purityValue: 925, grossWeight: 18.0, netWeight: 17.0, makingChargePerGram: 18, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 1800, quantity: 12, categoryId: categories[5].id, branchId: branch1.id,
    },
    // Bracelets
    {
      itemCode: "G-BRC-001", name: "22K Gold Bracelet", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 16.0, netWeight: 15.5, makingChargePerGram: 300, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 108000, quantity: 4, categoryId: categories[6].id, branchId: branch1.id,
    },
    {
      itemCode: "S-BRC-001", name: "Silver Kada Bracelet", metalType: MetalType.SILVER, purity: PurityType.K22_916,
      purityValue: 925, grossWeight: 45.0, netWeight: 44.0, makingChargePerGram: 14, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 4200, quantity: 8, categoryId: categories[6].id, branchId: branch1.id,
    },
    // Anklets
    {
      itemCode: "S-ANK-001", name: "Silver Payal Anklet", metalType: MetalType.SILVER, purity: PurityType.K22_916,
      purityValue: 925, grossWeight: 50.0, netWeight: 48.0, makingChargePerGram: 12, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 4500, quantity: 10, categoryId: categories[7].id, branchId: branch1.id,
    },
    // Pendant
    {
      itemCode: "G-PEN-001", name: "22K Gold Pendant", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 7.0, netWeight: 6.5, stonePrice: 5000, makingChargePerGram: 350,
      makingChargeType: "per_gram", hsnCode: "7113", tagPrice: 50000, quantity: 6, categoryId: categories[5].id, branchId: branch1.id,
    },
    // Watches (gold)
    {
      itemCode: "G-WAT-001", name: "22K Gold Watch for Men", metalType: MetalType.GOLD, purity: PurityType.K22_916,
      purityValue: 916, grossWeight: 65.0, netWeight: 62.0, makingChargePerGram: 400, makingChargeType: "per_gram",
      hsnCode: "7113", tagPrice: 450000, quantity: 1, categoryId: categories[9].id, branchId: branch1.id,
    },
  ];

  for (const item of inventoryItems) {
    await prisma.inventory.create({
      data: {
        ...item,
        grossWeight: item.grossWeight,
        netWeight: item.netWeight,
        stoneWeight: item.stoneWeight || 0,
        stonePrice: item.stonePrice || 0,
        makingChargePerGram: item.makingChargePerGram || 0,
        makingChargeFixed: item.makingChargeFixed || 0,
        makingChargePct: 0,
        wastagePercent: 0,
        minStock: 1,
        stockType: "PIECE",
      },
    });
  }
  console.log(`${inventoryItems.length} inventory items created`);

  // ─── Sample Customers ──────────────────────────────────────
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        name: "Meera Joshi",
        phone: "+91 99887 76655",
        email: "meera.joshi@email.com",
        address: "45 Hill View, Juhu, Mumbai",
        panNumber: "ABCPJ1234K",
        isVip: true,
      },
    }),
    prisma.customer.create({
      data: {
        name: "Vikram Singh",
        phone: "+91 88776 65544",
        email: "vikram.singh@email.com",
        address: "78 Marine Drive, Mumbai",
      },
    }),
    prisma.customer.create({
      data: {
        name: "Anita Desai",
        phone: "+91 77665 54433",
        address: "12 Palm Beach, Bandra, Mumbai",
        isVip: true,
      },
    }),
    prisma.customer.create({
      data: {
        name: "Rahul Mehta",
        phone: "+91 66554 43322",
        address: "90 SV Road, Andheri, Mumbai",
      },
    }),
    prisma.customer.create({
      data: {
        name: "Sunita Agarwal",
        phone: "+91 55443 32211",
        email: "sunita.a@email.com",
        address: "23 Link Road, Goregaon, Mumbai",
        panNumber: "BCDSA5678M",
      },
    }),
  ]);
  console.log(`${customers.length} customers created`);

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
