import { apiRequest, buildQueryString } from "./client";
import type {
  PaginatedResponse,
  Patient,
  PatientGender,
  PatientQueryParams,
  PatientStatus,
} from "@/types";

export interface PatientFormPayload {
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  doctorId: string;
  visitDate: string;
  notes?: string;
}

export const patientsApi = {
  list: (params: PatientQueryParams) =>
    apiRequest<PaginatedResponse<Patient>>(
      `/patients${buildQueryString(params as Record<string, string | number | undefined>)}`
    ),

  create: (payload: PatientFormPayload) =>
    apiRequest<Patient>("/patients", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<PatientFormPayload>) =>
    apiRequest<Patient>(`/patients/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiRequest<{ deletedId: string }>(`/patients/${id}`, {
      method: "DELETE",
    }),
};
