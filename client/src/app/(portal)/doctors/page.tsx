"use client";

import React, { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  Eye,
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
  useDeleteDoctor,
  useDoctors,
  useFilterOptions,
} from "@/queries/hooks";
import { ApiError } from "@/services/api/client";
import { formatDate, getInitials } from "@/lib/utils";
import type { Doctor, DoctorQueryParams } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { SearchInput } from "@/components/shared/SearchInput";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { TableSkeleton } from "@/components/shared/LoadingSkeletons";
import { DoctorFormModal } from "@/components/doctors/DoctorFormModal";

function DoctorsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [deletingDoctor, setDeletingDoctor] = useState<Doctor | null>(null);

  const queryParams = useMemo<DoctorQueryParams>(() => {
    const page = Number(searchParams.get("page")) || 1;
    const sortBy =
      (searchParams.get("sortBy") as DoctorQueryParams["sortBy"]) ||
      "createdAt";
    const sortOrder =
      (searchParams.get("sortOrder") as DoctorQueryParams["sortOrder"]) ||
      "desc";

    return {
      search: searchParams.get("search") || undefined,
      specialization: searchParams.get("specialization") || undefined,
      hospital: searchParams.get("hospital") || undefined,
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

  const { data, isLoading, isFetching, isError } = useDoctors(queryParams);
  const { data: filterOptions } = useFilterOptions();
  const deleteMutation = useDeleteDoctor();

  const hasActiveFilters = Boolean(
    queryParams.search ||
      queryParams.specialization ||
      queryParams.hospital ||
      queryParams.fromDate ||
      queryParams.toDate
  );

  async function handleConfirmDelete() {
    if (!deletingDoctor) return;
    try {
      const res = await deleteMutation.mutateAsync(deletingDoctor._id);
      toast.success(
        `Removed ${deletingDoctor.name}${
          res.deletedPatientsCount > 0
            ? ` and ${res.deletedPatientsCount} linked patient(s)`
            : ""
        }`
      );
      setDeletingDoctor(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete doctor"
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Doctor Directory
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage physicians, inspect caseloads, and view assigned patients.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingDoctor(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Add Doctor</span>
        </Button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchInput
              value={queryParams.search ?? ""}
              onDebouncedChange={(val) =>
                updateUrlParams({ search: val || undefined })
              }
              placeholder="Search by name, specialty, hospital, email..."
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter by specialization"
              value={queryParams.specialization ?? ""}
              onChange={(e) =>
                updateUrlParams({ specialization: e.target.value || undefined })
              }
              placeholder="All Specializations"
              options={(filterOptions?.specializations ?? []).map((s) => ({
                label: s,
                value: s,
              }))}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter by hospital"
              value={queryParams.hospital ?? ""}
              onChange={(e) =>
                updateUrlParams({ hospital: e.target.value || undefined })
              }
              placeholder="All Hospitals"
              options={(filterOptions?.hospitals ?? []).map((h) => ({
                label: h,
                value: h,
              }))}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Sort doctors"
              value={`${queryParams.sortBy}:${queryParams.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(":");
                updateUrlParams({ sortBy, sortOrder });
              }}
              options={[
                { label: "Newest First", value: "createdAt:desc" },
                { label: "Oldest First", value: "createdAt:asc" },
                { label: "Name (A–Z)", value: "name:asc" },
                { label: "Most Patients", value: "patientCount:desc" },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600">Joined Date:</span>
            <input
              type="date"
              value={queryParams.fromDate ?? ""}
              onChange={(e) =>
                updateUrlParams({ fromDate: e.target.value || undefined })
              }
              aria-label="Filter doctors from date"
              className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={queryParams.toDate ?? ""}
              onChange={(e) =>
                updateUrlParams({ toDate: e.target.value || undefined })
              }
              aria-label="Filter doctors to date"
              className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </Button>
          )}
        </div>
      </div>

      {/* Results Table / Cards */}
      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
          Failed to fetch doctor records. Please refresh and try again.
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title={hasActiveFilters ? "No matching doctors found" : "No doctors yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search keywords, specialty, hospital, or date filters."
              : "Register your first physician to begin assigning patients."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={clearAllFilters}>
                Reset Filters
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setEditingDoctor(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Add First Doctor</span>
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
                  <th className="px-5 py-3.5">Physician</th>
                  <th className="px-3.5 py-3.5">Specialization</th>
                  <th className="px-3.5 py-3.5">Hospital</th>
                  <th className="px-3.5 py-3.5">Contact</th>
                  <th className="px-3.5 py-3.5 text-center">Patients</th>
                  <th className="px-3.5 py-3.5">Added</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((doctor) => (
                  <tr
                    key={doctor._id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-700 ring-1 ring-teal-600/15">
                          {getInitials(doctor.name)}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/doctors/${doctor._id}`}
                            className="block truncate font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {doctor.name}
                          </Link>
                          <span className="block truncate max-w-[210px] text-xs text-slate-500">
                            {doctor.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-4">
                      <Badge variant="teal">{doctor.specialization}</Badge>
                    </td>
                    <td className="px-3.5 py-4 text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[165px]">
                          {doctor.hospital}
                        </span>
                      </div>
                    </td>
                    <td className="px-3.5 py-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        <span>{doctor.phone}</span>
                      </div>
                    </td>
                    <td className="px-3.5 py-4 text-center">
                      <Link
                        href={`/doctors/${doctor._id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20 hover:bg-sky-100 tabular-nums"
                      >
                        <Users className="h-3 w-3" />
                        <span>{doctor.patientCount ?? 0}</span>
                      </Link>
                    </td>
                    <td className="px-3.5 py-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(doctor.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/doctors/${doctor._id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-teal-600" />
                          <span>Patients</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDoctor(doctor);
                            setFormOpen(true);
                          }}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          title="Edit doctor"
                          aria-label={`Edit ${doctor.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingDoctor(doctor)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete doctor"
                          aria-label={`Delete ${doctor.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 md:hidden">
            {data.items.map((doctor) => (
              <div key={doctor._id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-700">
                      {getInitials(doctor.name)}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/doctors/${doctor._id}`}
                        className="block truncate font-semibold text-slate-900"
                      >
                        {doctor.name}
                      </Link>
                      <Badge variant="teal" className="mt-1">
                        {doctor.specialization}
                      </Badge>
                    </div>
                  </div>

                  <Badge variant="sky" className="tabular-nums">
                    {doctor.patientCount ?? 0}{" "}
                    {(doctor.patientCount ?? 0) === 1 ? "patient" : "patients"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    <span>{doctor.hospital}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>{doctor.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{doctor.email}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-400">
                    Added {formatDate(doctor.createdAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/doctors/${doctor._id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-700 px-3 text-xs font-medium text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Patients</span>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingDoctor(doctor);
                        setFormOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingDoctor(doctor)}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <PaginationControls
            pagination={data.pagination}
            onPageChange={(page) => updateUrlParams({ page })}
            isFetching={isFetching}
          />
        </div>
      )}

      <DoctorFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingDoctor(null);
        }}
        doctor={editingDoctor}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingDoctor)}
        onClose={() => setDeletingDoctor(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Doctor Record"
        description={`Are you sure you want to delete ${
          deletingDoctor?.name ?? "this doctor"
        }? Any patients currently assigned to this doctor (${
          deletingDoctor?.patientCount ?? 0
        }) will also be removed.`}
        confirmLabel="Delete Doctor"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default function DoctorsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <DoctorsContent />
    </Suspense>
  );
}
