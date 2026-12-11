import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  MONGODB_URI: z
    .string()
    .min(1)
    .default("mongodb://127.0.0.1:27017/doctor-tracker"),
  USE_EMBEDDED_MONGO: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  JWT_SECRET: z
    .string()
    .min(16, "JWT_SECRET must be at least 16 characters")
    .default("doctrack-dev-secret-change-in-production-min-32-chars"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CLIENT_URL: z.string().default("http://localhost:3000"),
  SEED_ADMIN_NAME: z.string().default("Dr. Elena Vance"),
  SEED_ADMIN_EMAIL: z.string().email().default("admin@doctrack.io"),
  SEED_ADMIN_PASSWORD: z.string().min(6).default("Admin@123456"),
});

export const env = envSchema.parse(process.env);
