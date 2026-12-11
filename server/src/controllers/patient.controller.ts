import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as patientService from "../services/patient.service.js";

export const listPatients = asyncHandler(async (req: Request, res: Response) => {
  const result = await patientService.listPatients(
    req.query as unknown as patientService.PatientListInput
  );
  res.status(200).json({ success: true, data: result });
});

export const createPatient = asyncHandler(async (req: Request, res: Response) => {
  const patient = await patientService.createPatient(req.body);
  res.status(201).json({ success: true, data: patient });
});

export const updatePatient = asyncHandler(async (req: Request, res: Response) => {
  const patient = await patientService.updatePatient(String(req.params.id), req.body);
  res.status(200).json({ success: true, data: patient });
});

export const deletePatient = asyncHandler(async (req: Request, res: Response) => {
  const result = await patientService.deletePatient(String(req.params.id));
  res.status(200).json({ success: true, data: result });
});
