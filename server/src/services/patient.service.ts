import mongoose from "mongoose";
import { Doctor } from "../models/Doctor.js";
import {
  Patient,
  type PatientGender,
  type PatientStatus,
} from "../models/Patient.js";
import { AppError } from "../utils/AppError.js";
import {
  buildDateRangeFilter,
  escapeRegex,
  normalizePagination,
} from "../utils/queryHelpers.js";

export interface PatientListInput {
  search?: string;
  condition?: string;
  status?: PatientStatus;
  doctorId?: string;
  fromDate?: string;
  toDate?: string;
  sortBy: "createdAt" | "visitDate" | "name";
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
}

export async function listPatients(input: PatientListInput) {
  const { page, limit, skip } = normalizePagination(input.page, input.limit);
  const filter: Record<string, unknown> = {};

  if (input.doctorId) {
    filter.doctorId = new mongoose.Types.ObjectId(input.doctorId);
  }
  if (input.condition) {
    filter.condition = input.condition;
  }
  if (input.status) {
    filter.status = input.status;
  }

  const dateRange = buildDateRangeFilter(input.fromDate, input.toDate);
  if (dateRange) {
    filter.visitDate = dateRange;
  }

  if (input.search) {
    const regex = new RegExp(escapeRegex(input.search), "i");
    filter.$or = [
      { name: regex },
      { condition: regex },
      { email: regex },
      { phone: regex },
    ];
  }

  const sortDir = input.sortOrder === "asc" ? 1 : -1;
  const sort: Record<string, 1 | -1> =
    input.sortBy === "name"
      ? { name: sortDir, createdAt: -1 }
      : input.sortBy === "visitDate"
        ? { visitDate: sortDir, createdAt: -1 }
        : { createdAt: sortDir };

  const [items, total] = await Promise.all([
    Patient.find(filter)
      .populate("doctorId", "name specialization hospital")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Patient.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createPatient(payload: {
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  doctorId: string;
  visitDate?: Date;
  notes?: string;
}) {
  const doctorExists = await Doctor.exists({ _id: payload.doctorId });
  if (!doctorExists) {
    throw new AppError(
      "Assigned doctor was not found",
      404,
      "DOCTOR_NOT_FOUND"
    );
  }

  const created = await Patient.create(payload);
  const populated = await Patient.findById(created._id)
    .populate("doctorId", "name specialization hospital")
    .lean();

  return populated;
}

export async function updatePatient(
  id: string,
  payload: Partial<{
    name: string;
    age: number;
    gender: PatientGender;
    phone: string;
    email: string;
    condition: string;
    status: PatientStatus;
    doctorId: string;
    visitDate: Date;
    notes: string;
  }>
) {
  if (payload.doctorId) {
    const doctorExists = await Doctor.exists({ _id: payload.doctorId });
    if (!doctorExists) {
      throw new AppError(
        "Assigned doctor was not found",
        404,
        "DOCTOR_NOT_FOUND"
      );
    }
  }

  const updated = await Patient.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  })
    .populate("doctorId", "name specialization hospital")
    .lean();

  if (!updated) {
    throw new AppError("Patient not found", 404, "PATIENT_NOT_FOUND");
  }

  return updated;
}

export async function deletePatient(id: string) {
  const deleted = await Patient.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError("Patient not found", 404, "PATIENT_NOT_FOUND");
  }

  return { deletedId: id };
}
