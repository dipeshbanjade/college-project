import mongoose from "mongoose";
import { ITeacherSubject } from "../TInterface/interfaceList";
const teacherSubjectSchema = new mongoose.Schema<ITeacherSubject>(
  {
    userId: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId as any,
      ref: "Category",
      required: [true, "Category ID is required"],
    },
    subCategoryId: {
      type: mongoose.Schema.Types.ObjectId as any,
      ref: "SubCategory",
      required: [true, "SubCategory ID is required"],
    },
    subSubCategoryId: {
      type: mongoose.Schema.Types.ObjectId as any,
      ref: "SubSubCategory",
      required: [true, "SubSubCategory ID is required"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);
export default mongoose.model<ITeacherSubject>(
  "TeacherSubject",
  teacherSubjectSchema,
);
