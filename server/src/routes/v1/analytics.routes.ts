import { Router } from "express";
import * as analyticsController from "../../controllers/analytics.controller.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { analyticsQuerySchema } from "../../validators/schemas.js";

const router = Router();

router.use(requireAuth);

router.get(
  "/analytics/dashboard",
  validateRequest({ query: analyticsQuerySchema }),
  analyticsController.getDashboardAnalytics
);

router.get("/filters/options", analyticsController.getFilterOptions);

export default router;
