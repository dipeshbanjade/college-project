import mongoose, { Schema, Document, Model } from "mongoose";
import { ISubject } from "../TInterface/interfaceList";

const subjectSchema = new Schema<ISubject>(
  {
    subjectName: {
      type: String,
      required: [true, "Subject name requried"],
      unique: true,
      trim: true,
    },
    createdBy: {
      type: String,
      required: [true, "Creator's name is required"],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDelete: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);
export default mongoose.model<ISubject>("Subject", subjectSchema);
