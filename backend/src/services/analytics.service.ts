import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { buildDateRangeFilter } from "../utils/queryHelpers.js";

export interface AnalyticsInput {
  range: "7d" | "30d" | "90d" | "all";
  fromDate?: string;
  toDate?: string;
}

function resolveDateRange(input: AnalyticsInput): { $gte?: Date; $lte?: Date } {
  const customRange = buildDateRangeFilter(input.fromDate, input.toDate);
  if (customRange) {
    return customRange;
  }

  if (input.range === "all") {
    return {};
  }

  const days = input.range === "7d" ? 7 : input.range === "30d" ? 30 : 90;
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));

  const end = new Date();
  end.setUTCHours(23, 59, 59, 999);

  return { $gte: start, $lte: end };
}

function formatTrendLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export async function getDashboardAnalytics(input: AnalyticsInput) {
  const dateFilter = resolveDateRange(input);
  const hasDateWindow = Object.keys(dateFilter).length > 0;

  const doctorMatch = hasDateWindow ? { createdAt: dateFilter } : {};
  const patientMatch = hasDateWindow ? { visitDate: dateFilter } : {};

  const [doctorAgg, patientAgg, specializationBreakdown] = await Promise.all([
    Doctor.aggregate([
      {
        $facet: {
          total: [{ $count: "count" }],
          inRange: [
            ...(hasDateWindow ? [{ $match: doctorMatch }] : []),
            { $count: "count" },
          ],
          trends: [
            ...(hasDateWindow ? [{ $match: doctorMatch }] : []),
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]),

    Patient.aggregate([
      {
        $facet: {
          total: [{ $count: "count" }],
          inRange: [
            ...(hasDateWindow ? [{ $match: patientMatch }] : []),
            { $count: "count" },
          ],
          statusCounts: [
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ],
          conditionBreakdown: [
            ...(hasDateWindow ? [{ $match: patientMatch }] : []),
            { $group: { _id: "$condition", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $limit: 8 },
            { $project: { _id: 0, condition: "$_id", count: 1 } },
          ],
          patientsPerDoctor: [
            ...(hasDateWindow ? [{ $match: patientMatch }] : []),
            { $group: { _id: "$doctorId", patientCount: { $sum: 1 } } },
            { $sort: { patientCount: -1 } },
            { $limit: 10 },
            {
              $lookup: {
                from: "doctors",
                localField: "_id",
                foreignField: "_id",
                as: "doctor",
              },
            },
            { $unwind: "$doctor" },
            {
              $project: {
                _id: 0,
                doctorId: { $toString: "$doctor._id" },
                name: "$doctor.name",
                specialization: "$doctor.specialization",
                hospital: "$doctor.hospital",
                patientCount: 1,
              },
            },
          ],
          trends: [
            ...(hasDateWindow ? [{ $match: patientMatch }] : []),
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$visitDate" },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]),

    Doctor.aggregate([
      {
        $lookup: {
          from: "patients",
          localField: "_id",
          foreignField: "doctorId",
          as: "patients",
        },
      },
      {
        $group: {
          _id: "$specialization",
          doctors: { $sum: 1 },
          patients: { $sum: { $size: "$patients" } },
        },
      },
      { $sort: { patients: -1, doctors: -1 } },
      {
        $project: {
          _id: 0,
          specialization: "$_id",
          doctors: 1,
          patients: 1,
        },
      },
    ]),
  ]);

  const dResult = doctorAgg[0] ?? {};
  const pResult = patientAgg[0] ?? {};

  const totalDoctors: number = dResult.total?.[0]?.count ?? 0;
  const totalPatients: number = pResult.total?.[0]?.count ?? 0;
  const newDoctorsInRange: number = dResult.inRange?.[0]?.count ?? 0;
  const newPatientsInRange: number = pResult.inRange?.[0]?.count ?? 0;

  const statusMap = new Map<string, number>();
  for (const row of pResult.statusCounts ?? []) {
    statusMap.set(row._id, row.count);
  }

  // Merge doctor & patient daily trend maps cleanly
  const trendMap = new Map<string, { doctors: number; patients: number }>();
  for (const row of dResult.trends ?? []) {
    const existing = trendMap.get(row._id) ?? { doctors: 0, patients: 0 };
    existing.doctors = row.count;
    trendMap.set(row._id, existing);
  }
  for (const row of pResult.trends ?? []) {
    const existing = trendMap.get(row._id) ?? { doctors: 0, patients: 0 };
    existing.patients = row.count;
    trendMap.set(row._id, existing);
  }

  const dateTrends = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, counts]) => ({
      date,
      label: formatTrendLabel(date),
      doctors: counts.doctors,
      patients: counts.patients,
    }));

  return {
    summary: {
      totalDoctors,
      totalPatients,
      avgPatientsPerDoctor:
        totalDoctors > 0
          ? Number((totalPatients / totalDoctors).toFixed(1))
          : 0,
      activePatients: statusMap.get("Active") ?? 0,
      underObservationPatients: statusMap.get("Under Observation") ?? 0,
      recoveredPatients: statusMap.get("Recovered") ?? 0,
      newDoctorsInRange,
      newPatientsInRange,
    },
    patientsPerDoctor: pResult.patientsPerDoctor ?? [],
    dateTrends,
    conditionBreakdown: pResult.conditionBreakdown ?? [],
    specializationBreakdown: specializationBreakdown ?? [],
  };
}

export async function getFilterOptions() {
  const [specializations, hospitals, conditions, doctors] = await Promise.all([
    Doctor.distinct("specialization"),
    Doctor.distinct("hospital"),
    Patient.distinct("condition"),
    Doctor.find().select("_id name specialization").sort({ name: 1 }).lean(),
  ]);

  return {
    specializations: specializations.sort(),
    hospitals: hospitals.sort(),
    conditions: conditions.sort(),
    doctors,
  };
}
