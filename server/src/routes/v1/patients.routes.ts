import { Router } from "express";
import * as patientController from "../../controllers/patient.controller.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import {
  createPatientBodySchema,
  idParamSchema,
  patientListQuerySchema,
  updatePatientBodySchema,
} from "../../validators/schemas.js";

const router = Router();

router.use(requireAuth);

router
  .route("/")
  .get(
    validateRequest({ query: patientListQuerySchema }),
    patientController.listPatients
  )
  .post(
    validateRequest({ body: createPatientBodySchema }),
    patientController.createPatient
  );

router
  .route("/:id")
  .patch(
    validateRequest({ params: idParamSchema, body: updatePatientBodySchema }),
    patientController.updatePatient
  )
  .delete(
    validateRequest({ params: idParamSchema }),
    patientController.deletePatient
  );

export default router;
