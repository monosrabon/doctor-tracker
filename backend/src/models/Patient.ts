import mongoose, { Document, Schema } from "mongoose";

export type PatientGender = "Male" | "Female" | "Other";
export type PatientStatus = "Active" | "Under Observation" | "Recovered";

export interface IPatient extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  doctorId: mongoose.Types.ObjectId;
  visitDate: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const patientSchema = new Schema<IPatient>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    age: {
      type: Number,
      required: true,
      min: 0,
      max: 130,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      required: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 25,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    condition: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    status: {
      type: String,
      enum: ["Active", "Under Observation", "Recovered"],
      default: "Active",
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    visitDate: {
      type: Date,
      default: () => new Date(),
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

// Compound & query-specific indexes for fast filtering, sorting & joins
patientSchema.index({ doctorId: 1, createdAt: -1 });
patientSchema.index({ doctorId: 1, visitDate: -1 });
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({ status: 1, createdAt: -1 });
patientSchema.index({ visitDate: -1 });
patientSchema.index({ createdAt: -1 });
patientSchema.index(
  { name: "text", condition: "text", email: "text", phone: "text" },
  { name: "patient_text_search" }
);

export const Patient = mongoose.model<IPatient>("Patient", patientSchema);
