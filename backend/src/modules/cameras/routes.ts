import { Router, Response } from "express";
import prisma from "../../config/prisma";
import { authenticate, authorize, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(authenticate);

// List cameras
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const cameras = await prisma.camera.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        branch: { select: { name: true } },
        alerts: { where: { resolved: false }, orderBy: { createdAt: "desc" }, take: 5 },
        _count: { select: { alerts: true } },
      },
    });
    res.json(cameras);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch cameras" });
  }
});

// Create camera
router.post("/", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const { name, location, streamUrl, ipAddress, brand, model, resolution, storageDays } = req.body;
    const branchId = req.user!.branchId;
    const camera = await prisma.camera.create({
      data: { name, location, streamUrl, ipAddress, brand, model, resolution, storageDays, branchId: branchId! },
    });
    res.status(201).json(camera);
  } catch (error) {
    res.status(500).json({ error: "Failed to create camera" });
  }
});

// Update camera
router.put("/:id", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const camera = await prisma.camera.update({ where: { id: req.params.id }, data: req.body });
    res.json(camera);
  } catch (error) {
    res.status(500).json({ error: "Failed to update camera" });
  }
});

// Toggle recording
router.patch("/:id/toggle-recording", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const camera = await prisma.camera.findUnique({ where: { id: req.params.id } });
    if (!camera) { res.status(404).json({ error: "Camera not found" }); return; }
    const updated = await prisma.camera.update({
      where: { id: req.params.id },
      data: { isRecording: !camera.isRecording },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to toggle recording" });
  }
});

// Camera alerts
router.get("/alerts", async (req: AuthRequest, res: Response) => {
  try {
    const { resolved, severity } = req.query;
    const where: any = {};
    if (resolved !== undefined) where.resolved = resolved === "true";
    if (severity) where.severity = severity;
    const alerts = await prisma.cameraAlert.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { camera: { select: { name: true, location: true } } },
    });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch alerts" });
  }
});

// Simulate motion alert
router.post("/alerts/simulate", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const { cameraId, type, message, severity } = req.body;
    const alert = await prisma.cameraAlert.create({
      data: { cameraId, type: type || "MOTION", message: message || "Motion detected", severity: severity || "WARNING" },
    });
    await prisma.camera.update({ where: { id: cameraId }, data: { lastMotionAt: new Date() } });
    res.status(201).json(alert);
  } catch (error) {
    res.status(500).json({ error: "Failed to simulate alert" });
  }
});

// Resolve alert
router.patch("/alerts/:id/resolve", authorize("ADMIN", "MANAGER"), async (req: AuthRequest, res: Response) => {
  try {
    const alert = await prisma.cameraAlert.update({
      where: { id: req.params.id },
      data: { resolved: true, resolvedAt: new Date() },
    });
    res.json(alert);
  } catch (error) {
    res.status(500).json({ error: "Failed to resolve alert" });
  }
});

// Camera stats
router.get("/stats/overview", async (req: AuthRequest, res: Response) => {
  try {
    const total = await prisma.camera.count();
    const active = await prisma.camera.count({ where: { isActive: true } });
    const recording = await prisma.camera.count({ where: { isRecording: true } });
    const unresolvedAlerts = await prisma.cameraAlert.count({ where: { resolved: false } });
    const criticalAlerts = await prisma.cameraAlert.count({ where: { resolved: false, severity: "CRITICAL" } });
    res.json({ total, active, recording, unresolvedAlerts, criticalAlerts });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
