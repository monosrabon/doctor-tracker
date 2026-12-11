"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useCreateDoctor, useUpdateDoctor } from "@/queries/hooks";
import { ApiError } from "@/services/api/client";
import type { Doctor } from "@/types";

const doctorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Doctor name must be at least 2 characters")
    .max(100, "Name is too long"),
  specialization: z
    .string()
    .trim()
    .min(2, "Specialization is required")
    .max(80, "Specialization is too long"),
  hospital: z
    .string()
    .trim()
    .min(2, "Hospital name is required")
    .max(120, "Hospital name is too long"),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(25, "Phone number is too long"),
  email: z.string().trim().email("Enter a valid email address"),
});

type DoctorFormValues = z.infer<typeof doctorSchema>;

interface DoctorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  doctor?: Doctor | null;
}

const SPECIALIZATION_PRESETS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Orthopedics",
  "Oncology",
  "Dermatology",
  "Internal Medicine",
  "Endocrinology",
  "Pulmonology",
];

export function DoctorFormModal({
  isOpen,
  onClose,
  doctor,
}: DoctorFormModalProps) {
  const isEditing = Boolean(doctor);
  const createMutation = useCreateDoctor();
  const updateMutation = useUpdateDoctor();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      name: "",
      specialization: "",
      hospital: "",
      phone: "",
      email: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: doctor?.name ?? "",
        specialization: doctor?.specialization ?? "",
        hospital: doctor?.hospital ?? "",
        phone: doctor?.phone ?? "",
        email: doctor?.email ?? "",
      });
    }
  }, [isOpen, doctor, reset]);

  async function onSubmit(values: DoctorFormValues) {
    try {
      if (isEditing && doctor) {
        await updateMutation.mutateAsync({ id: doctor._id, payload: values });
        toast.success(`Updated ${values.name}`);
      } else {
        await createMutation.mutateAsync(values);
        toast.success(`Added ${values.name} to directory`);
      }
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to save doctor record";
      toast.error(message);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Doctor Profile" : "Register New Doctor"}
      description={
        isEditing
          ? "Update physician contact or affiliation details."
          : "Add a physician to the clinical registry."
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full Name"
          placeholder="Dr. Sarah Jenkins"
          error={errors.name?.message}
          {...register("name")}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Input
              label="Specialization"
              placeholder="Cardiology"
              list="specialization-presets"
              error={errors.specialization?.message}
              {...register("specialization")}
            />
            <datalist id="specialization-presets">
              {SPECIALIZATION_PRESETS.map((spec) => (
                <option key={spec} value={spec} />
              ))}
            </datalist>
          </div>
          <Input
            label="Hospital / Clinic"
            placeholder="Metro General Hospital"
            error={errors.hospital?.message}
            {...register("hospital")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Phone Number"
            placeholder="+1 (555) 234-8910"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="s.jenkins@metrohealth.org"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={
              isSubmitting || createMutation.isPending || updateMutation.isPending
            }
          >
            {isEditing ? "Save Changes" : "Create Doctor"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
