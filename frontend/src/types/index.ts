export interface User {
  _id: string;
  name: string;
  email: string;
  role: "admin";
  createdAt?: string;
}

export interface Doctor {
  _id: string;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  patientCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type PatientGender = "Male" | "Female" | "Other";
export type PatientStatus = "Active" | "Under Observation" | "Recovered";

export interface PatientDoctorRef {
  _id: string;
  name: string;
  specialization: string;
  hospital: string;
}

export interface Patient {
  _id: string;
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  doctorId: string | PatientDoctorRef;
  visitDate: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
  };
}

export interface DoctorQueryParams {
  search?: string;
  specialization?: string;
  hospital?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: "createdAt" | "name" | "patientCount";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface PatientQueryParams {
  search?: string;
  condition?: string;
  status?: string;
  doctorId?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: "createdAt" | "visitDate" | "name";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface DashboardAnalytics {
  summary: {
    totalDoctors: number;
    totalPatients: number;
    avgPatientsPerDoctor: number;
    activePatients: number;
    underObservationPatients: number;
    recoveredPatients: number;
    newDoctorsInRange: number;
    newPatientsInRange: number;
  };
  patientsPerDoctor: Array<{
    doctorId: string;
    name: string;
    specialization: string;
    hospital: string;
    patientCount: number;
  }>;
  dateTrends: Array<{
    date: string;
    label: string;
    doctors: number;
    patients: number;
  }>;
  conditionBreakdown: Array<{
    condition: string;
    count: number;
  }>;
  specializationBreakdown: Array<{
    specialization: string;
    doctors: number;
    patients: number;
  }>;
}

export interface FilterOptions {
  specializations: string[];
  hospitals: string[];
  conditions: string[];
  doctors: Array<{ _id: string; name: string; specialization: string }>;
}
