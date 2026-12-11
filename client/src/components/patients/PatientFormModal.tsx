"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import {
  useCreatePatient,
  useCreatePatientUnderDoctor,
  useFilterOptions,
  useUpdatePatient,
} from "@/queries/hooks";
import { ApiError } from "@/services/api/client";
import { formatDateInput } from "@/lib/utils";
import type { Patient } from "@/types";

const patientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Patient name must be at least 2 characters")
    .max(100),
  age: z.coerce
    .number()
    .int("Age must be a whole number")
    .min(0, "Age must be 0 or greater")
    .max(130, "Enter a realistic age"),
  gender: z.enum(["Male", "Female", "Other"]),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(25),
  email: z.string().trim().email("Enter a valid email address"),
  condition: z
    .string()
    .trim()
    .min(2, "Medical condition is required")
    .max(100),
  status: z.enum(["Active", "Under Observation", "Recovered"]),
  doctorId: z.string().min(1, "Assigned doctor is required"),
  visitDate: z.string().min(1, "Visit date is required"),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface PatientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient?: Patient | null;
  lockedDoctorId?: string;
  lockedDoctorName?: string;
}

const CONDITION_PRESETS = [
  "Hypertension",
  "Type 2 Diabetes",
  "Arrhythmia",
  "Asthma",
  "Migraine",
  "Osteoarthritis",
  "Coronary Artery Disease",
  "Hypothyroidism",
  "COPD",
  "Dermatitis",
];

export function PatientFormModal({
  isOpen,
  onClose,
  patient,
  lockedDoctorId,
  lockedDoctorName,
}: PatientFormModalProps) {
  const isEditing = Boolean(patient);
  const { data: filterOptions } = useFilterOptions();
  const createMutation = useCreatePatient();
  const createUnderDoctorMutation = useCreatePatientUnderDoctor(
    lockedDoctorId || ""
  );
  const updateMutation = useUpdatePatient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: "",
      age: 35,
      gender: "Female",
      phone: "",
      email: "",
      condition: "",
      status: "Active",
      doctorId: lockedDoctorId ?? "",
      visitDate: formatDateInput(new Date().toISOString()),
      notes: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      const existingDoctorId =
        typeof patient?.doctorId === "object" && patient.doctorId !== null
          ? patient.doctorId._id
          : (patient?.doctorId ?? "");

      reset({
        name: patient?.name ?? "",
        age: patient?.age ?? 35,
        gender: patient?.gender ?? "Female",
        phone: patient?.phone ?? "",
        email: patient?.email ?? "",
        condition: patient?.condition ?? "",
        status: patient?.status ?? "Active",
        doctorId: lockedDoctorId ?? existingDoctorId,
        visitDate: formatDateInput(
          patient?.visitDate ?? new Date().toISOString()
        ),
        notes: patient?.notes ?? "",
      });
    }
  }, [isOpen, patient, lockedDoctorId, reset]);

  async function onSubmit(values: PatientFormValues) {
    try {
      if (isEditing && patient) {
        await updateMutation.mutateAsync({
          id: patient._id,
          payload: values,
        });
        toast.success(`Updated patient ${values.name}`);
      } else if (lockedDoctorId) {
        const rest = {
          name: values.name,
          age: values.age,
          gender: values.gender,
          phone: values.phone,
          email: values.email,
          condition: values.condition,
          status: values.status,
          visitDate: values.visitDate,
          notes: values.notes,
        };
        await createUnderDoctorMutation.mutateAsync(rest);
        toast.success(`Added ${values.name} under ${lockedDoctorName || "doctor"}`);
      } else {
        await createMutation.mutateAsync(values);
        toast.success(`Registered patient ${values.name}`);
      }
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to save patient record";
      toast.error(message);
    }
  }

  const doctorOptions = (filterOptions?.doctors ?? []).map((d) => ({
    value: d._id,
    label: `${d.name} (${d.specialization})`,
  }));

  const isPending =
    isSubmitting ||
    createMutation.isPending ||
    createUnderDoctorMutation.isPending ||
    updateMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Patient Record" : "Add New Patient"}
      description={
        lockedDoctorName
          ? `Assigning patient directly under ${lockedDoctorName}`
          : "Enter patient demographics, condition, and attending physician."
      }
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Patient Full Name"
              placeholder="Marcus Holloway"
              error={errors.name?.message}
              {...register("name")}
            />
          </div>
          <Input
            label="Age"
            type="number"
            min={0}
            max={130}
            error={errors.age?.message}
            {...register("age")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Gender"
            error={errors.gender?.message}
            options={[
              { label: "Female", value: "Female" },
              { label: "Male", value: "Male" },
              { label: "Other", value: "Other" },
            ]}
            {...register("gender")}
          />
          <Input
            label="Phone Number"
            placeholder="+1 (555) 890-1122"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="patient@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Input
              label="Medical Condition"
              placeholder="Hypertension"
              list="condition-presets"
              error={errors.condition?.message}
              {...register("condition")}
            />
            <datalist id="condition-presets">
              {CONDITION_PRESETS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <Select
            label="Care Status"
            error={errors.status?.message}
            options={[
              { label: "Active", value: "Active" },
              { label: "Under Observation", value: "Under Observation" },
              { label: "Recovered", value: "Recovered" },
            ]}
            {...register("status")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {lockedDoctorId ? (
            <Input
              label="Assigned Doctor"
              value={lockedDoctorName || "Selected Doctor"}
              disabled
            />
          ) : (
            <Select
              label="Assigned Doctor"
              placeholder="Select a physician..."
              options={doctorOptions}
              error={errors.doctorId?.message}
              {...register("doctorId")}
            />
          )}

          <Input
            label="Visit / Admission Date"
            type="date"
            error={errors.visitDate?.message}
            {...register("visitDate")}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold tracking-wide text-slate-700">
            Clinical Notes (Optional)
          </label>
          <textarea
            rows={3}
            placeholder="Follow-up notes, vitals summary, or medication regimen..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-3 focus:ring-teal-600/15"
            {...register("notes")}
          />
          {errors.notes?.message && (
            <p className="text-xs font-medium text-rose-600">
              {errors.notes.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isPending}>
            {isEditing ? "Save Changes" : "Register Patient"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
