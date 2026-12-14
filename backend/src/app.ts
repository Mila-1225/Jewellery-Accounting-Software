import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler } from "./middleware/error";

import authRoutes from "./modules/auth/routes";
import userRoutes from "./modules/users/routes";
import branchRoutes from "./modules/branches/routes";
import rateRoutes from "./modules/rates/routes";
import inventoryRoutes from "./modules/inventory/routes";
import billingRoutes from "./modules/billing/routes";
import accountingRoutes from "./modules/accounting/routes";
import customerRoutes from "./modules/customers/routes";
import reportRoutes from "./modules/reports/routes";
import adminRoutes from "./modules/admin/routes";
import employeeRoutes from "./modules/employees/routes";
import cameraRoutes from "./modules/cameras/routes";
import paymentSimRoutes from "./modules/payments/routes";

const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/rates", rateRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/accounting", accountingRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/cameras", cameraRoutes);
app.use("/api/payments", paymentSimRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

export default app;
