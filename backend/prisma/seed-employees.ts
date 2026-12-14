import { PrismaClient, EmployeeStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding employees, cameras...");

  const branch1 = await prisma.branch.findFirst({ where: { code: "MUM-001" } });
  const branch2 = await prisma.branch.findFirst({ where: { code: "AND-002" } });
  if (!branch1) { console.error("Branch not found. Run main seed first."); return; }

  // Employees
  const employees = [
    { employeeCode: "EMP-0001", name: "Rajesh Sharma", phone: "+91 98765 43210", email: "rajesh@kavinjewellery.com", designation: "Owner / Director", department: "Management", salary: 150000, dateOfJoining: new Date("2020-01-01"), branchId: branch1.id },
    { employeeCode: "EMP-0002", name: "Priya Patel", phone: "+91 98765 43211", email: "priya@kavinjewellery.com", designation: "Store Manager", department: "Operations", salary: 65000, dateOfJoining: new Date("2021-03-15"), branchId: branch1.id },
    { employeeCode: "EMP-0003", name: "Amit Kumar", phone: "+91 98765 43212", email: "amit@kavinjewellery.com", designation: "Senior Cashier", department: "Sales", salary: 35000, dateOfJoining: new Date("2021-06-01"), branchId: branch1.id },
    { employeeCode: "EMP-0004", name: "Suresh Gupta", phone: "+91 98765 43213", email: "suresh@kavinjewellery.com", designation: "Accountant", department: "Accounts", salary: 40000, dateOfJoining: new Date("2022-01-10"), branchId: branch1.id },
    { employeeCode: "EMP-0005", name: "Meena Devi", phone: "+91 98765 43214", designation: "Sales Associate", department: "Sales", salary: 25000, dateOfJoining: new Date("2022-05-20"), branchId: branch1.id },
    { employeeCode: "EMP-0006", name: "Vikram Singh", phone: "+91 98765 43215", designation: "Gold Smith", department: "Workshop", salary: 45000, dateOfJoining: new Date("2021-08-15"), branchId: branch1.id },
    { employeeCode: "EMP-0007", name: "Anjali Nair", phone: "+91 98765 43216", designation: "Sales Associate", department: "Sales", salary: 22000, dateOfJoining: new Date("2023-02-01"), branchId: branch2.id },
    { employeeCode: "EMP-0008", name: "Deepak Joshi", phone: "+91 98765 43217", designation: "Security Guard", department: "Security", salary: 18000, dateOfJoining: new Date("2022-11-01"), branchId: branch1.id },
  ];

  for (const emp of employees) {
    await prisma.employee.upsert({
      where: { employeeCode: emp.employeeCode },
      update: {},
      create: { ...emp, status: EmployeeStatus.ACTIVE },
    });
  }
  console.log(`${employees.length} employees seeded`);

  // Cameras
  const cameras = [
    { name: "CAM-01 Main Entrance", location: "Main Entrance", branchId: branch1.id, brand: "Hikvision", model: "DS-2CD2143G2-I", resolution: "4MP", isRecording: true, storageDays: 60 },
    { name: "CAM-02 Gold Counter", location: "Gold Display Counter", branchId: branch1.id, brand: "Hikvision", model: "DS-2CD2T47G2-LS", resolution: "4K", isRecording: true, storageDays: 90 },
    { name: "CAM-03 Silver Section", location: "Silver Display Area", branchId: branch1.id, brand: "Dahua", model: "IPC-HDW3849HP-AS-PV", resolution: "8MP", isRecording: true, storageDays: 60 },
    { name: "CAM-04 Cashier Desk", location: "Billing Counter", branchId: branch1.id, brand: "Hikvision", model: "DS-2CE16D0T-ITFS", resolution: "1080p", isRecording: true, storageDays: 90 },
    { name: "CAM-05 Safe Room", location: "Vault / Safe Room", branchId: branch1.id, brand: "Hikvision", model: "DS-2CD2143G2-I", resolution: "4MP", isRecording: true, storageDays: 90 },
    { name: "CAM-06 Back Office", location: "Office Area", branchId: branch1.id, brand: "Dahua", model: "IPC-HDW2439T-A-IL", resolution: "4MP", isRecording: false, storageDays: 30 },
    { name: "CAM-07 Andheri Entrance", location: "Main Entrance", branchId: branch2.id, brand: "Hikvision", model: "DS-2CD2143G2-I", resolution: "4MP", isRecording: true, storageDays: 60 },
    { name: "CAM-08 Parking", location: "Parking Area", branchId: branch1.id, brand: "Dahua", model: "IPC-HFW3849T1-IL", resolution: "4K", isRecording: true, storageDays: 45 },
  ];

  for (const cam of cameras) {
    const existing = await prisma.camera.findFirst({ where: { name: cam.name } });
    if (!existing) await prisma.camera.create({ data: cam });
  }
  console.log(`${cameras.length} cameras seeded`);

  // Sample attendance records for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const emps = await prisma.employee.findMany({ where: { status: "ACTIVE" } });
  for (let i = 0; i < Math.min(emps.length, 5); i++) {
    const checkIn = new Date(today);
    checkIn.setHours(9 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60));
    await prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: emps[i].id, date: today } },
      update: {},
      create: {
        employeeId: emps[i].id,
        date: today,
        checkIn,
        status: i < 2 ? "LATE" : "PRESENT",
        overtime: i === 0 ? 1.5 : null,
      },
    });
  }
  console.log("Attendance records seeded");

  console.log("Employee & camera seeding complete!");
}

main()
  .catch((e) => { console.error("Seed failed:", e); process.exit(1); })
  .finally(() => prisma.$disconnect());
