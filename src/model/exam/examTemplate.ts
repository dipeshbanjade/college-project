import mongoose, { Schema } from "mongoose";
import { IExamHeaderField, IExamSection, IExamTemplate } from "../../TInterface/exam";

const examHeaderFieldSchema = new Schema<IExamHeaderField>(
  {
    fieldId: { type: String, required: true },
    type: {
      type: String,
      enum: ["logo", "image", "title", "fm", "pm", "time", "subject", "text"],
      required: true,
    },
    label: { type: String, default: "" },
    value: { type: String, default: "" },
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    width: { type: Number, default: 20 },
    height: { type: Number, default: 8 },
    fontSize: { type: Number, default: 16 },
    textAlign: {
      type: String,
      enum: ["left", "center", "right"],
      default: "center",
    },
  },
  { _id: false },
);

const examSectionSchema = new Schema<IExamSection>(
  {
    sectionId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    numQuestions: { type: Number, required: true, min: 1 },
    marksPerQuestion: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const examTemplateSchema = new Schema<IExamTemplate>(
  {
    name: {
      type: String,
      required: [true, "Template name is required"],
      trim: true,
    },
    fields: {
      type: [examHeaderFieldSchema],
      default: [],
    },
    sections: {
      type: [examSectionSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator's ID is required"],
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model<IExamTemplate>(
  "ExamTemplate",
  examTemplateSchema,
);
