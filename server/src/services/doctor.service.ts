import mongoose, { type PipelineStage } from "mongoose";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { AppError } from "../utils/AppError.js";
import {
  buildDateRangeFilter,
  escapeRegex,
  normalizePagination,
} from "../utils/queryHelpers.js";

export interface DoctorListInput {
  search?: string;
  specialization?: string;
  hospital?: string;
  fromDate?: string;
  toDate?: string;
  sortBy: "createdAt" | "name" | "patientCount";
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
}

export async function listDoctors(input: DoctorListInput) {
  const { page, limit, skip } = normalizePagination(input.page, input.limit);
  const match: Record<string, unknown> = {};

  if (input.specialization) {
    match.specialization = input.specialization;
  }
  if (input.hospital) {
    match.hospital = input.hospital;
  }

  const dateRange = buildDateRangeFilter(input.fromDate, input.toDate);
  if (dateRange) {
    match.createdAt = dateRange;
  }

  if (input.search) {
    const regex = new RegExp(escapeRegex(input.search), "i");
    match.$or = [
      { name: regex },
      { specialization: regex },
      { hospital: regex },
      { email: regex },
    ];
  }

  const sortDir = input.sortOrder === "asc" ? 1 : -1;

  const patientCountLookupStages: PipelineStage[] = [
    {
      $lookup: {
        from: "patients",
        let: { docId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$doctorId", "$$docId"] } } },
          { $count: "count" },
        ],
        as: "patientStats",
      },
    },
    {
      $addFields: {
        patientCount: {
          $ifNull: [{ $arrayElemAt: ["$patientStats.count", 0] }, 0],
        },
      },
    },
    { $project: { patientStats: 0 } },
  ];

  const pipeline: PipelineStage[] = [{ $match: match }];

  if (input.sortBy === "patientCount") {
    pipeline.push(
      ...(patientCountLookupStages as PipelineStage.Lookup[]),
      { $sort: { patientCount: sortDir, createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }],
          metadata: [{ $count: "total" }],
        },
      }
    );
  } else {
    // Paginate BEFORE $lookup so MongoDB only joins patients for the current page
    const sortStage: Record<string, 1 | -1> =
      input.sortBy === "name"
        ? { name: sortDir, createdAt: -1 }
        : { createdAt: sortDir };

    pipeline.push(
      { $sort: sortStage },
      {
        $facet: {
          items: [
            { $skip: skip },
            { $limit: limit },
            ...(patientCountLookupStages as PipelineStage.FacetPipelineStage[]),
          ],
          metadata: [{ $count: "total" }],
        },
      }
    );
  }

  const [result] = await Doctor.aggregate(pipeline);
  const items = result?.items ?? [];
  const total: number = result?.metadata?.[0]?.total ?? 0;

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

export async function getDoctorById(id: string) {
  const [doctor, patientCount] = await Promise.all([
    Doctor.findById(id).lean(),
    Patient.countDocuments({ doctorId: new mongoose.Types.ObjectId(id) }),
  ]);

  if (!doctor) {
    throw new AppError("Doctor not found", 404, "DOCTOR_NOT_FOUND");
  }

  return {
    ...doctor,
    patientCount,
  };
}

export async function createDoctor(payload: {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
}) {
  const doctor = await Doctor.create(payload);
  return {
    ...doctor.toObject(),
    patientCount: 0,
  };
}

export async function updateDoctor(
  id: string,
  payload: Partial<{
    name: string;
    specialization: string;
    hospital: string;
    phone: string;
    email: string;
  }>
) {
  const doctor = await Doctor.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();

  if (!doctor) {
    throw new AppError("Doctor not found", 404, "DOCTOR_NOT_FOUND");
  }

  const patientCount = await Patient.countDocuments({ doctorId: doctor._id });

  return {
    ...doctor,
    patientCount,
  };
}

export async function deleteDoctor(id: string) {
  const doctor = await Doctor.findById(id).lean();
  if (!doctor) {
    throw new AppError("Doctor not found", 404, "DOCTOR_NOT_FOUND");
  }

  const [patientDeleteResult] = await Promise.all([
    Patient.deleteMany({ doctorId: doctor._id }),
    Doctor.deleteOne({ _id: doctor._id }),
  ]);

  return {
    deletedId: id,
    deletedPatientsCount: patientDeleteResult.deletedCount ?? 0,
  };
}
