import { apiRequest, buildQueryString } from "./client";
import type {
  Doctor,
  DoctorQueryParams,
  PaginatedResponse,
  Patient,
  PatientQueryParams,
} from "@/types";
import type { PatientFormPayload } from "./patients";

export interface DoctorFormPayload {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
}

export const doctorsApi = {
  list: (params: DoctorQueryParams) =>
    apiRequest<PaginatedResponse<Doctor>>(
      `/doctors${buildQueryString(params as Record<string, string | number | undefined>)}`
    ),

  getById: (id: string) => apiRequest<Doctor>(`/doctors/${id}`),

  create: (payload: DoctorFormPayload) =>
    apiRequest<Doctor>("/doctors", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<DoctorFormPayload>) =>
    apiRequest<Doctor>(`/doctors/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiRequest<{ deletedId: string; deletedPatientsCount: number }>(
      `/doctors/${id}`,
      {
        method: "DELETE",
      }
    ),

  listPatients: (doctorId: string, params: PatientQueryParams) =>
    apiRequest<PaginatedResponse<Patient>>(
      `/doctors/${doctorId}/patients${buildQueryString(
        params as Record<string, string | number | undefined>
      )}`
    ),

  createPatientUnderDoctor: (
    doctorId: string,
    payload: Omit<PatientFormPayload, "doctorId">
  ) =>
    apiRequest<Patient>(`/doctors/${doctorId}/patients`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
