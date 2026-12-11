import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as analyticsService from "../services/analytics.service.js";

export const getDashboardAnalytics = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await analyticsService.getDashboardAnalytics(
      req.query as unknown as analyticsService.AnalyticsInput
    );
    res.status(200).json({ success: true, data });
  }
);

export const getFilterOptions = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await analyticsService.getFilterOptions();
    res.status(200).json({ success: true, data });
  }
);
