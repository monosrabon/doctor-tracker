import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../../controllers/auth.controller.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { loginBodySchema } from "../../validators/schemas.js";
import { env } from "../../config/env.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many login attempts. Please wait 15 minutes and try again.",
    },
  },
});

router.post(
  "/login",
  loginLimiter,
  validateRequest({ body: loginBodySchema }),
  authController.login
);
router.post("/logout", authController.logout);
router.get("/me", requireAuth, authController.me);

export default router;
