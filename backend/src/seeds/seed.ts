import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { User } from "../models/User.js";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";

function daysAgo(days: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

const SAMPLE_DOCTORS = [
  {
    name: "Dr. Sarah Jenkins",
    specialization: "Cardiology",
    hospital: "Metro General Hospital",
    phone: "+1 (555) 210-4401",
    email: "sarah.jenkins@metrogeneral.org",
    daysAgo: 82,
  },
  {
    name: "Dr. Marcus Chen",
    specialization: "Neurology",
    hospital: "St. Jude Medical Center",
    phone: "+1 (555) 210-4402",
    email: "marcus.chen@stjudehealth.org",
    daysAgo: 74,
  },
  {
    name: "Dr. Priya Patel",
    specialization: "Pediatrics",
    hospital: "Mercy Children's Clinic",
    phone: "+1 (555) 210-4403",
    email: "priya.patel@mercychildrens.org",
    daysAgo: 65,
  },
  {
    name: "Dr. Daniel Brooks",
    specialization: "Orthopedics",
    hospital: "Metro General Hospital",
    phone: "+1 (555) 210-4404",
    email: "daniel.brooks@metrogeneral.org",
    daysAgo: 58,
  },
  {
    name: "Dr. Sofia Alvarez",
    specialization: "Endocrinology",
    hospital: "Summit Heart & Health",
    phone: "+1 (555) 210-4405",
    email: "sofia.alvarez@summithealth.org",
    daysAgo: 49,
  },
  {
    name: "Dr. Liam O'Connor",
    specialization: "Pulmonology",
    hospital: "Northside Regional Hospital",
    phone: "+1 (555) 210-4406",
    email: "liam.oconnor@northsidemed.org",
    daysAgo: 41,
  },
  {
    name: "Dr. Amara Okafor",
    specialization: "Internal Medicine",
    hospital: "St. Jude Medical Center",
    phone: "+1 (555) 210-4407",
    email: "amara.okafor@stjudehealth.org",
    daysAgo: 33,
  },
  {
    name: "Dr. Ethan Takahashi",
    specialization: "Oncology",
    hospital: "Summit Heart & Health",
    phone: "+1 (555) 210-4408",
    email: "ethan.takahashi@summithealth.org",
    daysAgo: 25,
  },
  {
    name: "Dr. Hannah Lindqvist",
    specialization: "Cardiology",
    hospital: "Northside Regional Hospital",
    phone: "+1 (555) 210-4409",
    email: "hannah.lindqvist@northsidemed.org",
    daysAgo: 18,
  },
  {
    name: "Dr. Noah Benitez",
    specialization: "Dermatology",
    hospital: "Mercy Children's Clinic",
    phone: "+1 (555) 210-4410",
    email: "noah.benitez@mercychildrens.org",
    daysAgo: 12,
  },
  {
    name: "Dr. Claire Moreau",
    specialization: "Neurology",
    hospital: "Metro General Hospital",
    phone: "+1 (555) 210-4411",
    email: "claire.moreau@metrogeneral.org",
    daysAgo: 6,
  },
  {
    name: "Dr. Vikram Rao",
    specialization: "Internal Medicine",
    hospital: "Summit Heart & Health",
    phone: "+1 (555) 210-4412",
    email: "vikram.rao@summithealth.org",
    daysAgo: 2,
  },
];

const PATIENT_NAMES = [
  "Alice Montgomery",
  "Benjamin Carter",
  "Clara Nguyen",
  "David Kowalski",
  "Evelyn Ross",
  "Felix Hernandez",
  "Grace Kim",
  "Henry Abbott",
  "Isla MacLeod",
  "Julian Vance",
  "Kendra Morales",
  "Lucas Bennett",
  "Maya Deshmukh",
  "Nathaniel Shaw",
  "Olivia Foster",
  "Parker Lin",
  "Quinn Gallagher",
  "Rachel Goldberg",
  "Samuel Adeyemi",
  "Tessa Lombardi",
  "Umar Siddiqui",
  "Victoria Cho",
  "Wyatt Mercer",
  "Ximena Delgado",
  "Yusuf Ibrahim",
  "Zoe Reynolds",
  "Arthur Pendelton",
  "Bella Russo",
  "Caleb Zimmerman",
  "Diana Osei",
  "Eleanor Wright",
  "Gavin McAllister",
  "Hazel Sinclair",
  "Ian Gallagher",
  "Jasmine Kaur",
  "Owen Whitaker",
];

const CONDITIONS = [
  "Hypertension",
  "Type 2 Diabetes",
  "Arrhythmia",
  "Asthma",
  "Migraine",
  "Osteoarthritis",
  "Hypothyroidism",
  "COPD",
];

const STATUSES = ["Active", "Under Observation", "Recovered"] as const;
const GENDERS = ["Female", "Male", "Other"] as const;

export async function seedDatabaseIfEmpty(force = false): Promise<{
  seeded: boolean;
  doctorsCount: number;
  patientsCount: number;
}> {
  const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);

  await User.findOneAndUpdate(
    { email: env.SEED_ADMIN_EMAIL.toLowerCase() },
    {
      name: env.SEED_ADMIN_NAME,
      email: env.SEED_ADMIN_EMAIL.toLowerCase(),
      passwordHash,
      role: "admin",
    },
    { upsert: true, new: true }
  );

  const existingDoctors = await Doctor.countDocuments();
  if (existingDoctors > 0 && !force) {
    const existingPatients = await Patient.countDocuments();
    return {
      seeded: false,
      doctorsCount: existingDoctors,
      patientsCount: existingPatients,
    };
  }

  if (force) {
    await Promise.all([Patient.deleteMany({}), Doctor.deleteMany({})]);
  }

  const createdDoctors = await Doctor.insertMany(
    SAMPLE_DOCTORS.map((doc) => ({
      name: doc.name,
      specialization: doc.specialization,
      hospital: doc.hospital,
      phone: doc.phone,
      email: doc.email,
      createdAt: daysAgo(doc.daysAgo),
      updatedAt: daysAgo(doc.daysAgo),
    }))
  );

  // Assign varying caseloads so "Patients per Doctor" visualization looks natural
  const caseloadWeights = [6, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1];
  const patientsPayload: Array<Record<string, unknown>> = [];
  let pIdx = 0;

  createdDoctors.forEach((doc, dIdx) => {
    const count = caseloadWeights[dIdx] ?? 2;
    for (let i = 0; i < count; i++) {
      const name = PATIENT_NAMES[pIdx % PATIENT_NAMES.length];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, ".");
      const age = 22 + ((pIdx * 7) % 58);
      const gender = GENDERS[pIdx % 2];
      const condition = CONDITIONS[(pIdx + dIdx) % CONDITIONS.length];
      const status = STATUSES[(pIdx + i) % STATUSES.length];
      const visitOffset = (pIdx * 2) % 29;
      const visitDate = daysAgo(visitOffset);

      patientsPayload.push({
        name,
        age,
        gender,
        phone: `+1 (555) 7${String(10 + pIdx).padStart(2, "0")}-${String(
          3100 + pIdx * 17
        ).slice(0, 4)}`,
        email: `${slug}.${pIdx + 1}@patientmail.org`,
        condition,
        status,
        doctorId: doc._id,
        visitDate,
        notes: `Routine clinical evaluation for ${condition.toLowerCase()}.`,
        createdAt: visitDate,
        updatedAt: visitDate,
      });
      pIdx++;
    }
  });

  const createdPatients = await Patient.insertMany(patientsPayload);

  return {
    seeded: true,
    doctorsCount: createdDoctors.length,
    patientsCount: createdPatients.length,
  };
}

// Allow running directly via `npm run seed`
const isDirectExecution =
  process.argv[1] && process.argv[1].endsWith("seed.ts");

if (isDirectExecution) {
  (async () => {
    try {
      await connectDatabase();
      const result = await seedDatabaseIfEmpty(true);
      console.log(
        `Seeded admin (${env.SEED_ADMIN_EMAIL}), ${result.doctorsCount} doctors, and ${result.patientsCount} patients.`
      );
      await disconnectDatabase();
      process.exit(0);
    } catch (error) {
      console.error("Seed failed:", error);
      process.exit(1);
    }
  })();
}
