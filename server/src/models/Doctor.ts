import mongoose, { Document, Schema } from "mongoose";

export interface IDoctor extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const doctorSchema = new Schema<IDoctor>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    hospital: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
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
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

// Compound & single-field indexes for filtered + sorted pagination
doctorSchema.index({ createdAt: -1 });
doctorSchema.index({ specialization: 1, createdAt: -1 });
doctorSchema.index({ hospital: 1, createdAt: -1 });
doctorSchema.index({ name: 1 });
doctorSchema.index(
  { name: "text", specialization: "text", hospital: "text", email: "text" },
  { name: "doctor_text_search" }
);

export const Doctor = mongoose.model<IDoctor>("Doctor", doctorSchema);
