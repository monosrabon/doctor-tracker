"use client";

import React, { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import {
  useDeletePatient,
  useFilterOptions,
  usePatients,
} from "@/queries/hooks";
import { ApiError } from "@/services/api/client";
import { formatDate, getInitials } from "@/lib/utils";
import type { Patient, PatientQueryParams, PatientStatus } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { SearchInput } from "@/components/shared/SearchInput";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { TableSkeleton } from "@/components/shared/LoadingSkeletons";
import { PatientFormModal } from "@/components/patients/PatientFormModal";

const STATUS_BADGE: Record<PatientStatus, "sky" | "amber" | "emerald"> = {
  Active: "sky",
  "Under Observation": "amber",
  Recovered: "emerald",
};

function PatientsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);

  const queryParams = useMemo<PatientQueryParams>(() => {
    const page = Number(searchParams.get("page")) || 1;
    const sortBy =
      (searchParams.get("sortBy") as PatientQueryParams["sortBy"]) ||
      "createdAt";
    const sortOrder =
      (searchParams.get("sortOrder") as PatientQueryParams["sortOrder"]) ||
      "desc";

    return {
      search: searchParams.get("search") || undefined,
      condition: searchParams.get("condition") || undefined,
      status: searchParams.get("status") || undefined,
      doctorId: searchParams.get("doctorId") || undefined,
      fromDate: searchParams.get("fromDate") || undefined,
      toDate: searchParams.get("toDate") || undefined,
      sortBy,
      sortOrder,
      page,
      limit: 10,
    };
  }, [searchParams]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, val]) => {
        if (val === undefined || val === "") {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      });
      if (!("page" in updates)) {
        next.set("page", "1");
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const clearAllFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const { data, isLoading, isFetching, isError } = usePatients(queryParams);
  const { data: filterOptions } = useFilterOptions();
  const deleteMutation = useDeletePatient();

  const hasActiveFilters = Boolean(
    queryParams.search ||
      queryParams.condition ||
      queryParams.status ||
      queryParams.doctorId ||
      queryParams.fromDate ||
      queryParams.toDate
  );

  async function handleConfirmDelete() {
    if (!deletingPatient) return;
    try {
      await deleteMutation.mutateAsync(deletingPatient._id);
      toast.success(`Deleted patient ${deletingPatient.name}`);
      setDeletingPatient(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete patient"
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Patient Registry
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter by condition or visit date, edit, and manage patient
            records.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingPatient(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Add Patient</span>
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchInput
              value={queryParams.search ?? ""}
              onDebouncedChange={(val) =>
                updateUrlParams({ search: val || undefined })
              }
              placeholder="Search name, condition, phone, email..."
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter by condition"
              value={queryParams.condition ?? ""}
              onChange={(e) =>
                updateUrlParams({ condition: e.target.value || undefined })
              }
              placeholder="All Conditions"
              options={(filterOptions?.conditions ?? []).map((c) => ({
                label: c,
                value: c,
              }))}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter by assigned doctor"
              value={queryParams.doctorId ?? ""}
              onChange={(e) =>
                updateUrlParams({ doctorId: e.target.value || undefined })
              }
              placeholder="All Doctors"
              options={(filterOptions?.doctors ?? []).map((d) => ({
                label: `${d.name} (${d.specialization})`,
                value: d._id,
              }))}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Filter by status"
              value={queryParams.status ?? ""}
              onChange={(e) =>
                updateUrlParams({ status: e.target.value || undefined })
              }
              placeholder="All Statuses"
              options={[
                { label: "Active", value: "Active" },
                { label: "Under Observation", value: "Under Observation" },
                { label: "Recovered", value: "Recovered" },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600">Visit Date:</span>
            <input
              type="date"
              value={queryParams.fromDate ?? ""}
              onChange={(e) =>
                updateUrlParams({ fromDate: e.target.value || undefined })
              }
              aria-label="Filter patients from date"
              className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={queryParams.toDate ?? ""}
              onChange={(e) =>
                updateUrlParams({ toDate: e.target.value || undefined })
              }
              aria-label="Filter patients to date"
              className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
            />

            <div className="w-40 sm:ml-2">
              <Select
                aria-label="Sort patients"
                value={`${queryParams.sortBy}:${queryParams.sortOrder}`}
                onChange={(e) => {
                  const [sortBy, sortOrder] = e.target.value.split(":");
                  updateUrlParams({ sortBy, sortOrder });
                }}
                options={[
                  { label: "Newest Added", value: "createdAt:desc" },
                  { label: "Visit Date (Recent)", value: "visitDate:desc" },
                  { label: "Visit Date (Oldest)", value: "visitDate:asc" },
                  { label: "Name (A–Z)", value: "name:asc" },
                ]}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
          Failed to fetch patient records. Please try again.
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            hasActiveFilters ? "No matching patients found" : "No patients yet"
          }
          description={
            hasActiveFilters
              ? "Try broadening your condition, doctor, or date-range filters."
              : "Register your first patient to populate the clinical registry."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={clearAllFilters}>
                Reset Filters
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setEditingPatient(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Add First Patient</span>
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-3.5 py-3.5">Age / Gender</th>
                  <th className="px-3.5 py-3.5">Condition</th>
                  <th className="px-3.5 py-3.5">Status</th>
                  <th className="px-3.5 py-3.5">Assigned Doctor</th>
                  <th className="px-3.5 py-3.5">Visit Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((patient) => {
                  const doctorObj =
                    typeof patient.doctorId === "object" &&
                    patient.doctorId !== null
                      ? patient.doctorId
                      : null;

                  return (
                    <tr
                      key={patient._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-xs font-bold text-sky-700 ring-1 ring-sky-600/15">
                            {getInitials(patient.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {patient.name}
                            </p>
                            <p className="truncate max-w-[230px] text-xs text-slate-500">
                              {patient.phone} • {patient.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {patient.age} yrs • {patient.gender}
                      </td>
                      <td className="px-3.5 py-4">
                        <Badge variant="neutral">{patient.condition}</Badge>
                      </td>
                      <td className="px-3.5 py-4">
                        <Badge variant={STATUS_BADGE[patient.status]}>
                          {patient.status}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-4 whitespace-nowrap">
                        {doctorObj ? (
                          <Link
                            href={`/doctors/${doctorObj._id}`}
                            className="group inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800"
                          >
                            <Stethoscope className="h-3.5 w-3.5 shrink-0" />
                            <span className="group-hover:underline">
                              {doctorObj.name}
                            </span>
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(patient.visitDate || patient.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPatient(patient);
                              setFormOpen(true);
                            }}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                            title="Edit patient"
                            aria-label={`Edit ${patient.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPatient(patient)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="Delete patient"
                            aria-label={`Delete ${patient.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="divide-y divide-slate-100 md:hidden">
            {data.items.map((patient) => {
              const doctorObj =
                typeof patient.doctorId === "object" &&
                patient.doctorId !== null
                  ? patient.doctorId
                  : null;

              return (
                <div key={patient._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {patient.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {patient.age} yrs • {patient.gender}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[patient.status]}>
                      {patient.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{patient.condition}</Badge>
                    {doctorObj && (
                      <Link
                        href={`/doctors/${doctorObj._id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-teal-700"
                      >
                        <Stethoscope className="h-3 w-3" />
                        <span>{doctorObj.name}</span>
                      </Link>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span>{patient.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      <span className="truncate">{patient.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-[11px] text-slate-400">
                      Visit: {formatDate(patient.visitDate || patient.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingPatient(patient);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingPatient(patient)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationControls
            pagination={data.pagination}
            onPageChange={(page) => updateUrlParams({ page })}
            isFetching={isFetching}
          />
        </div>
      )}

      <PatientFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingPatient(null);
        }}
        patient={editingPatient}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingPatient)}
        onClose={() => setDeletingPatient(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Patient Record"
        description={`Are you sure you want to permanently remove ${
          deletingPatient?.name ?? "this patient"
        } from the patient registry?`}
        confirmLabel="Delete Patient"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default function PatientsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <PatientsContent />
    </Suspense>
  );
}
