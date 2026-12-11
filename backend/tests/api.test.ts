import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../src/app.js";
import { seedDatabaseIfEmpty } from "../src/seeds/seed.js";
import { env } from "../src/config/env.js";

let mongoServer: MongoMemoryServer;
const app = createApp();

describe("Doctor Tracker REST API", () => {
  let agent: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri("doctor-tracker-test"));
    await seedDatabaseIfEmpty(true);
    agent = request.agent(app);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe("Authentication & Route Protection", () => {
    it("blocks unauthenticated access to protected endpoints", async () => {
      const [doctorsRes, patientsRes, analyticsRes, meRes] = await Promise.all([
        request(app).get("/api/v1/doctors"),
        request(app).get("/api/v1/patients"),
        request(app).get("/api/v1/analytics/dashboard"),
        request(app).get("/api/v1/auth/me"),
      ]);

      expect(doctorsRes.status).toBe(401);
      expect(patientsRes.status).toBe(401);
      expect(analyticsRes.status).toBe(401);
      expect(meRes.status).toBe(401);
    });

    it("rejects invalid login credentials and resists NoSQL injection payloads", async () => {
      const badPass = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: env.SEED_ADMIN_EMAIL, password: "wrong-password" });
      expect(badPass.status).toBe(401);

      const nosqlAttempt = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: { $gt: "" }, password: { $gt: "" } });
      expect(nosqlAttempt.status).toBe(400);
    });

    it("authenticates seeded admin, sets HttpOnly cookie, and hydrates /auth/me", async () => {
      const loginRes = await agent.post("/api/v1/auth/login").send({
        email: env.SEED_ADMIN_EMAIL,
        password: env.SEED_ADMIN_PASSWORD,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data.user.email).toBe(
        env.SEED_ADMIN_EMAIL.toLowerCase()
      );
      expect(loginRes.headers["set-cookie"]?.[0]).toContain("HttpOnly");

      const meRes = await agent.get("/api/v1/auth/me");
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.role).toBe("admin");
    });
  });

  describe("Doctor Management & Doctor-Scoped Patients", () => {
    let createdDoctorId = "";
    let createdPatientId = "";

    it("lists seeded doctors with pagination and patientCount", async () => {
      const res = await agent.get("/api/v1/doctors?page=1&limit=5");
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBe(5);
      expect(res.body.data.pagination.total).toBe(12);
      expect(typeof res.body.data.items[0].patientCount).toBe("number");
    });

    it("filters and searches doctors accurately", async () => {
      const res = await agent.get(
        "/api/v1/doctors?specialization=Cardiology&search=Jenkins"
      );
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBe(1);
      expect(res.body.data.items[0].name).toContain("Sarah Jenkins");
    });

    it("creates a doctor and rejects duplicate emails", async () => {
      const payload = {
        name: "Dr. Nora Al-Mansoor",
        specialization: "Cardiology",
        hospital: "Mercy Heart Institute",
        phone: "+1 (555) 901-2233",
        email: "nora.almansoor@mercyheart.org",
      };

      const createRes = await agent.post("/api/v1/doctors").send(payload);
      expect(createRes.status).toBe(201);
      createdDoctorId = createRes.body.data._id;
      expect(createRes.body.data.patientCount).toBe(0);

      const dupRes = await agent.post("/api/v1/doctors").send(payload);
      expect(dupRes.status).toBe(409);
    });

    it("adds a patient under a specific doctor, lists them, and deletes them", async () => {
      const addRes = await agent
        .post(`/api/v1/doctors/${createdDoctorId}/patients`)
        .send({
          name: "Tariq Rahman",
          age: 44,
          gender: "Male",
          phone: "+1 (555) 612-8899",
          email: "tariq.rahman@example.com",
          condition: "Arrhythmia",
          status: "Active",
          visitDate: "2026-12-01",
        });

      expect(addRes.status).toBe(201);
      createdPatientId = addRes.body.data._id;

      const listRes = await agent.get(
        `/api/v1/doctors/${createdDoctorId}/patients`
      );
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.items.length).toBe(1);
      expect(listRes.body.data.items[0].name).toBe("Tariq Rahman");

      const doctorRes = await agent.get(`/api/v1/doctors/${createdDoctorId}`);
      expect(doctorRes.status).toBe(200);
      expect(doctorRes.body.data.patientCount).toBe(1);

      const delPatientRes = await agent.delete(
        `/api/v1/patients/${createdPatientId}`
      );
      expect(delPatientRes.status).toBe(200);

      const delDocRes = await agent.delete(`/api/v1/doctors/${createdDoctorId}`);
      expect(delDocRes.status).toBe(200);
    });
  });

  describe("Dedicated Patient Management & Analytics", () => {
    it("filters patients by condition, status, search, and paginates", async () => {
      const res = await agent.get(
        "/api/v1/patients?condition=Hypertension&page=1&limit=5"
      );
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThan(0);
      for (const p of res.body.data.items) {
        expect(p.condition).toBe("Hypertension");
        expect(p.doctorId).toHaveProperty("name");
      }
    });

    it("updates a patient record cleanly", async () => {
      const listRes = await agent.get("/api/v1/patients?limit=1");
      const patient = listRes.body.data.items[0];

      const patchRes = await agent
        .patch(`/api/v1/patients/${patient._id}`)
        .send({ status: "Recovered", notes: "Cleared after follow-up." });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.status).toBe("Recovered");
      expect(patchRes.body.data.notes).toBe("Cleared after follow-up.");
    });

    it("returns aggregated dashboard analytics", async () => {
      const res = await agent.get("/api/v1/analytics/dashboard?range=90d");
      expect(res.status).toBe(200);
      const { summary, patientsPerDoctor, dateTrends, conditionBreakdown } =
        res.body.data;

      expect(summary.totalDoctors).toBe(12);
      expect(summary.totalPatients).toBe(36);
      expect(patientsPerDoctor.length).toBeGreaterThan(0);
      expect(dateTrends.length).toBeGreaterThan(0);
      expect(conditionBreakdown.length).toBeGreaterThan(0);
    });
  });
});
