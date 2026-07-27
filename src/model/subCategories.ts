import mongoose from "mongoose";
import { ISubCategory } from "../TInterface/interfaceList";
const subCategorySchema = new mongoose.Schema<ISubCategory>(
  {
    name: {
      type: String,
      required: [true, "SubCategory name is required"],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      //   required: [true, "SubCategory description is required"],
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId as any,
      ref: "User",
      required: [true, "Creator's ID is required"],
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId as any,
      ref: "Category",
      // required: [true, "Category ID is required"],
    },
    thumbnail: {
      public_id: {
        type: String,
        // required: [true, "Thumbnail public ID is required"],
      },
      url: {
        type: String,
        // required: [true, "Thumbnail URL is required"],
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);
export default mongoose.model<ISubCategory>("SubCategory", subCategorySchema);
