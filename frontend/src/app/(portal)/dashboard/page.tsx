"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Calendar,
  Plus,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { useDashboardAnalytics } from "@/queries/hooks";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DashboardSkeleton } from "@/components/shared/LoadingSkeletons";
import { DoctorFormModal } from "@/components/doctors/DoctorFormModal";
import { PatientFormModal } from "@/components/patients/PatientFormModal";
import type { AnalyticsQueryParams } from "@/services/api/analytics";

const RegistrationTrendsChart = dynamic(
  () =>
    import("@/components/charts/DashboardCharts").then(
      (mod) => mod.RegistrationTrendsChart
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
    ),
  }
);

const PatientsPerDoctorChart = dynamic(
  () =>
    import("@/components/charts/DashboardCharts").then(
      (mod) => mod.PatientsPerDoctorChart
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
    ),
  }
);

const ConditionDonutChart = dynamic(
  () =>
    import("@/components/charts/DashboardCharts").then(
      (mod) => mod.ConditionDonutChart
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
    ),
  }
);

const RANGE_OPTIONS: Array<{
  label: string;
  value: NonNullable<AnalyticsQueryParams["range"]>;
}> = [
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "90 Days", value: "90d" },
  { label: "All Time", value: "all" },
];

export default function DashboardPage() {
  const [range, setRange] = useState<NonNullable<AnalyticsQueryParams["range"]>>("30d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [patientModalOpen, setPatientModalOpen] = useState(false);

  const queryParams = useMemo<AnalyticsQueryParams>(
    () => ({
      range: fromDate || toDate ? undefined : range,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    }),
    [range, fromDate, toDate]
  );

  const { data, isLoading, isError, refetch } = useDashboardAnalytics(queryParams);

  const kpis = useMemo(() => {
    if (!data) return [];
    const { summary } = data;
    return [
      {
        label: "Total Doctors",
        value: summary.totalDoctors,
        sub: `+${summary.newDoctorsInRange} in selected period`,
        icon: Stethoscope,
        accent: "bg-teal-50 text-teal-700",
      },
      {
        label: "Total Patients",
        value: summary.totalPatients,
        sub: `+${summary.newPatientsInRange} in selected period`,
        icon: Users,
        accent: "bg-sky-50 text-sky-700",
      },
      {
        label: "Avg Patients / Doctor",
        value: summary.avgPatientsPerDoctor.toFixed(1),
        sub: "Caseload efficiency ratio",
        icon: TrendingUp,
        accent: "bg-indigo-50 text-indigo-700",
      },
      {
        label: "Active Cases",
        value: summary.activePatients,
        sub: `${summary.underObservationPatients} observing • ${summary.recoveredPatients} recovered`,
        icon: UserCheck,
        accent: "bg-emerald-50 text-emerald-700",
      },
    ];
  }, [data]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Clinical Operations Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Real-time physician capacity, patient inflow, and condition trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={() => setDoctorModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Add Doctor</span>
          </Button>
          <Button onClick={() => setPatientModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Add Patient</span>
          </Button>
        </div>
      </div>

      {/* Date Range Filter Strip */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Calendar className="h-3.5 w-3.5 text-teal-600" />
            Timeframe:
          </span>
          {RANGE_OPTIONS.map((opt) => {
            const active = !fromDate && !toDate && range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setRange(opt.value);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-teal-700 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="text-slate-500 font-medium">Custom:</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="Analytics start date"
            className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="Analytics end date"
            className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
          />
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError || !data ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-700">
            Could not load dashboard analytics.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-3"
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {kpi.label}
                    </span>
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.accent}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">{kpi.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Primary Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Date-Based Registration Trends
                  </h3>
                  <p className="text-xs text-slate-500">
                    Daily doctors onboarded vs patients admitted
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5 text-teal-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
                    Patients
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sky-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
                    Doctors
                  </span>
                </div>
              </div>
              <RegistrationTrendsChart data={data.dateTrends} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Patients per Doctor
                  </h3>
                  <p className="text-xs text-slate-500">
                    Top physicians by active patient caseload
                  </p>
                </div>
                <Link
                  href="/doctors"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <span>All Doctors</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <PatientsPerDoctorChart data={data.patientsPerDoctor} />
            </div>
          </div>

          {/* Secondary Insights Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Patient Condition Breakdown
                  </h3>
                  <p className="text-xs text-slate-500">
                    Most prevalent diagnoses in registry
                  </p>
                </div>
                <Link
                  href="/patients"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <span>All Patients</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <ConditionDonutChart data={data.conditionBreakdown} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Specialty Capacity & Caseload
                  </h3>
                  <p className="text-xs text-slate-500">
                    Doctor & patient distribution across clinical departments
                  </p>
                </div>
                <Activity className="h-4 w-4 text-teal-600" />
              </div>

              {data.specializationBreakdown.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  No specialization records yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="pb-2.5 pr-4">Specialization</th>
                        <th className="pb-2.5 px-4 text-right">Doctors</th>
                        <th className="pb-2.5 px-4 text-right">Patients</th>
                        <th className="pb-2.5 pl-4 text-right">Avg Load</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.specializationBreakdown.slice(0, 7).map((row) => {
                        const avg =
                          row.doctors > 0
                            ? (row.patients / row.doctors).toFixed(1)
                            : "0.0";
                        return (
                          <tr
                            key={row.specialization}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="py-2.5 pr-4 font-medium text-slate-800">
                              <Badge variant="teal">{row.specialization}</Badge>
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">
                              {row.doctors}
                            </td>
                            <td className="py-2.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                              {row.patients}
                            </td>
                            <td className="py-2.5 pl-4 text-right text-slate-500 tabular-nums">
                              {avg}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <DoctorFormModal
        isOpen={doctorModalOpen}
        onClose={() => setDoctorModalOpen(false)}
      />
      <PatientFormModal
        isOpen={patientModalOpen}
        onClose={() => setPatientModalOpen(false)}
      />
    </div>
  );
}
