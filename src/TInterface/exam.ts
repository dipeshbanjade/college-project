import { Document, Types } from "mongoose";

// ============================================================
// Exam feature types — templates (header layout + section
// structure) and papers (a teacher's filled-in instance of a
// template for one subject). Kept separate from interfaceList.ts
// on purpose: everything the exam feature needs lives in this one
// file, alongside src/model/exam and src/controller/exam, so a
// future bug in this feature never requires touching shared types.
// ============================================================

// A single field the admin/teacher dragged onto the exam header
// canvas — x/y/width/height are percentages of the canvas so the
// layout stays correct at any print/preview size.
export interface IExamHeaderField {
  fieldId: string;
  type:
    | "logo"
    | "image"
    | "title"
    | "fm"
    | "pm"
    | "time"
    | "subject"
    | "text";
  label: string;
  value: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  textAlign: "left" | "center" | "right";
}

// A question-group in the paper body, e.g. "MCQ" — 9 questions x 1
// mark, or "Long Questions" — 2 questions x 8 marks. Total marks for
// a section is always numQuestions * marksPerQuestion (not stored,
// computed wherever it's shown, so it can never drift out of sync).
export interface IExamSection {
  sectionId: string;
  title: string;
  numQuestions: number;
  marksPerQuestion: number;
}

export interface IExamTemplate extends Document {
  name: string;
  fields: IExamHeaderField[];
  sections: IExamSection[];
  createdBy: Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IExamPaperQuestion {
  questionId: string;
  // Set when this question was pulled from a chapter's practice
  // question bank instead of typed fresh — kept for traceability only.
  sourceQuestionId?: Types.ObjectId;
  text: string;
  options?: string[];
  answer?: string;
}

export interface IExamPaperSection {
  sectionId: string;
  title: string;
  numQuestions: number;
  marksPerQuestion: number;
  questions: IExamPaperQuestion[];
}

export interface IExamPaper extends Document {
  title: string;
  categoryId: Types.ObjectId;
  subCategoryId: Types.ObjectId;
  subSubCategoryId: Types.ObjectId;
  // The template this paper was created from. Header fields and
  // section structure are copied onto the paper at creation time
  // (below) so editing the template later never changes a paper
  // that's already been built from it.
  templateId: Types.ObjectId;
  headerFields: IExamHeaderField[];
  sections: IExamPaperSection[];
  createdBy: Types.ObjectId;
  status: "draft" | "final";
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
