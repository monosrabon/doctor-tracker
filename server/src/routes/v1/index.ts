import { Router } from "express";
import authRoutes from "./auth.routes.js";
import doctorsRoutes from "./doctors.routes.js";
import patientsRoutes from "./patients.routes.js";
import analyticsRoutes from "./analytics.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  });
});

router.use("/auth", authRoutes);
router.use("/doctors", doctorsRoutes);
router.use("/patients", patientsRoutes);
router.use("/", analyticsRoutes);

export default router;
