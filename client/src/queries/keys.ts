import type { DoctorQueryParams, PatientQueryParams } from "@/types";
import type { AnalyticsQueryParams } from "@/services/api/analytics";

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  doctors: {
    all: ["doctors"] as const,
    list: (params: DoctorQueryParams) => ["doctors", "list", params] as const,
    detail: (id: string) => ["doctors", "detail", id] as const,
    patients: (doctorId: string, params: PatientQueryParams) =>
      ["doctors", "detail", doctorId, "patients", params] as const,
  },
  patients: {
    all: ["patients"] as const,
    list: (params: PatientQueryParams) => ["patients", "list", params] as const,
  },
  analytics: {
    all: ["analytics"] as const,
    dashboard: (params: AnalyticsQueryParams) =>
      ["analytics", "dashboard", params] as const,
  },
  filters: {
    options: ["filters", "options"] as const,
  },
};
