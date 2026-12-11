import mongoose from "mongoose";
import { z } from "zod";

const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ID format",
  });

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const loginBodySchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const createDoctorBodySchema = z.object({
  name: z.string().trim().min(2).max(100),
  specialization: z.string().trim().min(2).max(80),
  hospital: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(25),
  email: z.string().trim().email().toLowerCase(),
});

export const updateDoctorBodySchema = createDoctorBodySchema.partial();

export const doctorListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  specialization: z.string().trim().max(80).optional(),
  hospital: z.string().trim().max(120).optional(),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
  sortBy: z.enum(["createdAt", "name", "patientCount"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const createPatientBodySchema = z.object({
  name: z.string().trim().min(2).max(100),
  age: z.coerce.number().int().min(0).max(130),
  gender: z.enum(["Male", "Female", "Other"]),
  phone: z.string().trim().min(7).max(25),
  email: z.string().trim().email().toLowerCase(),
  condition: z.string().trim().min(2).max(100),
  status: z.enum(["Active", "Under Observation", "Recovered"]).default("Active"),
  doctorId: objectIdSchema,
  visitDate: z.coerce.date().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const createPatientUnderDoctorBodySchema = createPatientBodySchema.omit({
  doctorId: true,
});

export const updatePatientBodySchema = createPatientBodySchema.partial();

export const patientListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  condition: z.string().trim().max(100).optional(),
  status: z.enum(["Active", "Under Observation", "Recovered"]).optional(),
  doctorId: objectIdSchema.optional(),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
  sortBy: z.enum(["createdAt", "visitDate", "name"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const analyticsQuerySchema = z.object({
  range: z.enum(["7d", "30d", "90d", "all"]).default("30d"),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
});
