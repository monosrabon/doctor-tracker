import { apiRequest, buildQueryString } from "./client";
import type { DashboardAnalytics, FilterOptions } from "@/types";

export interface AnalyticsQueryParams {
  range?: "7d" | "30d" | "90d" | "all";
  fromDate?: string;
  toDate?: string;
}

export const analyticsApi = {
  getDashboard: (params: AnalyticsQueryParams) =>
    apiRequest<DashboardAnalytics>(
      `/analytics/dashboard${buildQueryString(
        params as Record<string, string | undefined>
      )}`
    ),

  getFilterOptions: () => apiRequest<FilterOptions>("/filters/options"),
};
