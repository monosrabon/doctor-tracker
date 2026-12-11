"use client";

import React, { use, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  useDeletePatient,
  useDoctor,
  useDoctorPatients,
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
import { DoctorFormModal } from "@/components/doctors/DoctorFormModal";

const STATUS_BADGE: Record<PatientStatus, "sky" | "amber" | "emerald"> = {
  Active: "sky",
  "Under Observation": "amber",
  Recovered: "emerald",
};

export default function DoctorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: doctorId } = use(params);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [addPatientOpen, setAddPatientOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);
  const [editDoctorOpen, setEditDoctorOpen] = useState(false);

  const patientQuery = useMemo<PatientQueryParams>(
    () => ({
      search: search || undefined,
      status: status || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      sortBy: "createdAt",
      sortOrder: "desc",
      page,
      limit: 10,
    }),
    [search, status, fromDate, toDate, page]
  );

  const {
    data: doctor,
    isLoading: doctorLoading,
    isError: doctorError,
  } = useDoctor(doctorId);

  const {
    data: patientsData,
    isLoading: patientsLoading,
    isFetching: patientsFetching,
  } = useDoctorPatients(doctorId, patientQuery);

  const deletePatientMutation = useDeletePatient();

  const resetFilters = useCallback(() => {
    setSearch("");
    setStatus("");
    setFromDate("");
    setToDate("");
    setPage(1);
  }, []);

  async function handleConfirmDeletePatient() {
    if (!deletingPatient) return;
    try {
      await deletePatientMutation.mutateAsync(deletingPatient._id);
      toast.success(`Removed ${deletingPatient.name} from patient list`);
      setDeletingPatient(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete patient"
      );
    }
  }

  if (doctorLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (doctorError || !doctor) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Doctor record not found
        </h2>
        <p className="text-sm text-slate-500">
          This physician may have been removed or the ID is invalid.
        </p>
        <Link
          href="/doctors"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Doctors</span>
        </Link>
      </div>
    );
  }

  const hasFilters = Boolean(search || status || fromDate || toDate);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/doctors"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Doctor Directory</span>
        </Link>
      </div>

      {/* Doctor Profile Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-lg font-bold text-white shadow-sm">
              {getInitials(doctor.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  {doctor.name}
                </h2>
                <Badge variant="teal">{doctor.specialization}</Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  {doctor.hospital}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="h-4 w-4 text-slate-400" />
                  {doctor.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-slate-400" />
                  {doctor.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Joined {formatDate(doctor.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" onClick={() => setEditDoctorOpen(true)}>
              <Pencil className="h-4 w-4" />
              <span>Edit Doctor</span>
            </Button>
            <Button
              onClick={() => {
                setEditingPatient(null);
                setAddPatientOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Patient</span>
            </Button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-xs font-medium text-slate-500">
              Assigned Patients
            </span>
            <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {doctor.patientCount ?? patientsData?.pagination.total ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-xs font-medium text-slate-500">
              Department
            </span>
            <p className="mt-1 text-base font-semibold text-slate-900 truncate">
              {doctor.specialization}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-xs font-medium text-slate-500">
              Primary Facility
            </span>
            <p className="mt-1 text-base font-semibold text-slate-900 truncate">
              {doctor.hospital}
            </p>
          </div>
        </div>
      </div>

      {/* Doctor's Corresponding Patients Section */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Corresponding Patients
              </h3>
              <p className="text-xs text-slate-500">
                Patients directly under {doctor.name}&apos;s care
              </p>
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Filters</span>
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <SearchInput
                value={search}
                onDebouncedChange={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                placeholder="Search patient name, condition, phone..."
              />
            </div>
            <div className="md:col-span-3">
              <Select
                aria-label="Filter by patient status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                placeholder="All Statuses"
                options={[
                  { label: "Active", value: "Active" },
                  { label: "Under Observation", value: "Under Observation" },
                  { label: "Recovered", value: "Recovered" },
                ]}
              />
            </div>
            <div className="md:col-span-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Visit from date"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Visit to date"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-700 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {patientsLoading ? (
          <TableSkeleton rows={5} />
        ) : !patientsData || patientsData.items.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              hasFilters
                ? "No matching patients under this doctor"
                : "No patients assigned yet"
            }
            description={
              hasFilters
                ? "Adjust your search or date filters to view assigned patients."
                : `Add the first patient under ${doctor.name} to track their condition.`
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Reset Filters
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setEditingPatient(null);
                    setAddPatientOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Patient</span>
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Patient</th>
                    <th className="px-4 py-3.5">Demographics</th>
                    <th className="px-4 py-3.5">Condition</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Visit Date</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patientsData.items.map((patient) => (
                    <tr
                      key={patient._id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {patient.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {patient.email} • {patient.phone}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 tabular-nums">
                        {patient.age} yrs • {patient.gender}
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant="neutral">{patient.condition}</Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={STATUS_BADGE[patient.status]}>
                          {patient.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500 tabular-nums">
                        {formatDate(patient.visitDate || patient.createdAt)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPatient(patient);
                              setAddPatientOpen(true);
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
                            title="Remove patient from doctor"
                            aria-label={`Delete ${patient.name}`}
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

            <PaginationControls
              pagination={patientsData.pagination}
              onPageChange={setPage}
              isFetching={patientsFetching}
            />
          </div>
        )}
      </div>

      <PatientFormModal
        isOpen={addPatientOpen}
        onClose={() => {
          setAddPatientOpen(false);
          setEditingPatient(null);
        }}
        patient={editingPatient}
        lockedDoctorId={editingPatient ? undefined : doctor._id}
        lockedDoctorName={editingPatient ? undefined : doctor.name}
      />

      <DoctorFormModal
        isOpen={editDoctorOpen}
        onClose={() => setEditDoctorOpen(false)}
        doctor={doctor}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingPatient)}
        onClose={() => setDeletingPatient(null)}
        onConfirm={handleConfirmDeletePatient}
        title="Remove Patient"
        description={`Are you sure you want to delete ${
          deletingPatient?.name ?? "this patient"
        } from ${doctor.name}'s patient list? This action cannot be undone.`}
        confirmLabel="Delete Patient"
        isLoading={deletePatientMutation.isPending}
      />
    </div>
  );
}
