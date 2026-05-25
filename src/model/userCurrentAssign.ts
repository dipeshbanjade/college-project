import mongoose from "mongoose";
import { IUserCurrentAssign } from "../TInterface/interfaceList";
const userCurrentAssignSchema = new mongoose.Schema<IUserCurrentAssign>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId as any,
      ref: "User",
      required: [true, "User ID is required"],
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
    currentActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);
export default mongoose.model<IUserCurrentAssign>(
  "UserCurrentAssign",
  userCurrentAssignSchema,
);
