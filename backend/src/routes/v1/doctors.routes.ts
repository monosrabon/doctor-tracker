import { Router } from "express";
import * as doctorController from "../../controllers/doctor.controller.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  createDoctorBodySchema,
  createPatientUnderDoctorBodySchema,
  doctorListQuerySchema,
  idParamSchema,
  patientListQuerySchema,
  updateDoctorBodySchema,
} from "../../validators/schemas.js";

const router = Router();

router.use(requireAuth);

router
  .route("/")
  .get(
    validateRequest({ query: doctorListQuerySchema }),
    doctorController.listDoctors
  )
  .post(
    validateRequest({ body: createDoctorBodySchema }),
    doctorController.createDoctor
  );

router
  .route("/:id")
  .get(validateRequest({ params: idParamSchema }), doctorController.getDoctor)
  .patch(
    validateRequest({ params: idParamSchema, body: updateDoctorBodySchema }),
    doctorController.updateDoctor
  )
  .delete(
    validateRequest({ params: idParamSchema }),
    doctorController.deleteDoctor
  );

router
  .route("/:id/patients")
  .get(
    validateRequest({ params: idParamSchema, query: patientListQuerySchema }),
    doctorController.listDoctorPatients
  )
  .post(
    validateRequest({
      params: idParamSchema,
      body: createPatientUnderDoctorBodySchema,
    }),
    doctorController.createPatientUnderDoctor
  );

export default router;
