import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as doctorService from "../services/doctor.service.js";
import * as patientService from "../services/patient.service.js";

export const listDoctors = asyncHandler(async (req: Request, res: Response) => {
  const result = await doctorService.listDoctors(
    req.query as unknown as doctorService.DoctorListInput
  );
  res.status(200).json({ success: true, data: result });
});

export const getDoctor = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await doctorService.getDoctorById(String(req.params.id));
  res.status(200).json({ success: true, data: doctor });
});

export const createDoctor = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await doctorService.createDoctor(req.body);
  res.status(201).json({ success: true, data: doctor });
});

export const updateDoctor = asyncHandler(async (req: Request, res: Response) => {
  const doctor = await doctorService.updateDoctor(String(req.params.id), req.body);
  res.status(200).json({ success: true, data: doctor });
});

export const deleteDoctor = asyncHandler(async (req: Request, res: Response) => {
  const result = await doctorService.deleteDoctor(String(req.params.id));
  res.status(200).json({ success: true, data: result });
});

export const listDoctorPatients = asyncHandler(
  async (req: Request, res: Response) => {
    const doctorId = String(req.params.id);
    await doctorService.getDoctorById(doctorId);
    const result = await patientService.listPatients({
      ...(req.query as unknown as patientService.PatientListInput),
      doctorId,
    });
    res.status(200).json({ success: true, data: result });
  }
);

export const createPatientUnderDoctor = asyncHandler(
  async (req: Request, res: Response) => {
    const patient = await patientService.createPatient({
      ...req.body,
      doctorId: String(req.params.id),
    });
    res.status(201).json({ success: true, data: patient });
  }
);
