"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardAnalytics } from "@/types";

const CHART_PALETTE = [
  "#0f766e",
  "#0284c7",
  "#6366f1",
  "#f59e0b",
  "#ec4899",
  "#10b981",
  "#8b5cf6",
];

export const RegistrationTrendsChart = React.memo(
  function RegistrationTrendsChart({
    data,
  }: {
    data: DashboardAnalytics["dateTrends"];
  }) {
    if (!data || data.length === 0) {
      return (
        <div className="flex h-72 items-center justify-center text-sm text-slate-400">
          No activity recorded in selected date range.
        </div>
      );
    }

    return (
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient id="patientsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="doctorsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              minTickGap={20}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                fontSize: "12px",
              }}
            />
            <Area
              type="monotone"
              dataKey="patients"
              name="Patients"
              stroke="#0f766e"
              strokeWidth={2.25}
              fillOpacity={1}
              fill="url(#patientsGrad)"
            />
            <Area
              type="monotone"
              dataKey="doctors"
              name="Doctors"
              stroke="#0284c7"
              strokeWidth={2.25}
              fillOpacity={1}
              fill="url(#doctorsGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }
);

export const PatientsPerDoctorChart = React.memo(
  function PatientsPerDoctorChart({
    data,
  }: {
    data: DashboardAnalytics["patientsPerDoctor"];
  }) {
    if (!data || data.length === 0) {
      return (
        <div className="flex h-72 items-center justify-center text-sm text-slate-400">
          No doctor caseload data available yet.
        </div>
      );
    }

    const chartData = data.slice(0, 8).map((item) => ({
      ...item,
      shortName:
        item.name.length > 18 ? `${item.name.slice(0, 16)}…` : item.name,
    }));

    return (
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="#e2e8f0"
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="shortName"
              width={120}
              tick={{ fontSize: 11, fill: "#334155" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => [`${value ?? 0} patients`, "Caseload"]}
              labelFormatter={(label, payload) => {
                const entry = payload?.[0]?.payload as
                  | { name?: string; specialization?: string }
                  | undefined;
                return entry?.name
                  ? `${entry.name} • ${entry.specialization ?? ""}`
                  : String(label ?? "");
              }}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey="patientCount"
              name="Patients"
              fill="#0f766e"
              radius={[0, 6, 6, 0]}
              barSize={18}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
);

export const ConditionDonutChart = React.memo(function ConditionDonutChart({
  data,
}: {
  data: DashboardAnalytics["conditionBreakdown"];
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No patient condition data recorded.
      </div>
    );
  }

  const topData = data.slice(0, 6);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="h-56 w-full sm:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={topData}
              dataKey="count"
              nameKey="condition"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={3}
            >
              {topData.map((entry, idx) => (
                <Cell
                  key={entry.condition}
                  fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="flex-1 space-y-2">
        {topData.map((item, idx) => (
          <div
            key={item.condition}
            className="flex items-center justify-between text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                }}
              />
              <span className="truncate font-medium text-slate-700">
                {item.condition}
              </span>
            </div>
            <span className="font-semibold text-slate-900 tabular-nums">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
