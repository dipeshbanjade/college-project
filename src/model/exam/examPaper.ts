import mongoose, { Schema } from "mongoose";
import {
  IExamHeaderField,
  IExamPaper,
  IExamPaperQuestion,
  IExamPaperSection,
} from "../../TInterface/exam";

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

const examPaperQuestionSchema = new Schema<IExamPaperQuestion>(
  {
    questionId: { type: String, required: true },
    sourceQuestionId: { type: mongoose.Schema.Types.ObjectId },
    text: { type: String, default: "" },
    options: { type: [String], default: [] },
    answer: { type: String, default: "" },
  },
  { _id: false },
);

const examPaperSectionSchema = new Schema<IExamPaperSection>(
  {
    sectionId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    numQuestions: { type: Number, required: true, min: 1 },
    marksPerQuestion: { type: Number, required: true, min: 0 },
    questions: { type: [examPaperQuestionSchema], default: [] },
  },
  { _id: false },
);

const examPaperSchema = new Schema<IExamPaper>(
  {
    title: {
      type: String,
      required: [true, "Paper title is required"],
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    subCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
      required: true,
    },
    subSubCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubSubCategory",
      required: true,
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ExamTemplate",
      required: true,
    },
    headerFields: {
      type: [examHeaderFieldSchema],
      default: [],
    },
    sections: {
      type: [examPaperSectionSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator's ID is required"],
    },
    status: {
      type: String,
      enum: ["draft", "final"],
      default: "draft",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model<IExamPaper>("ExamPaper", examPaperSchema);
