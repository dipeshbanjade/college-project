import Module from "node:module";
import mongoose, { Schema, Document, Model } from "mongoose";
import { ICategory } from "../TInterface/interfaceList";

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Category description is required"],
      trim: true,
    },
    createdBy: {
      type: String,
      required: [true, "Creator's name is required"],
      trim: true,
    },
    thumbnail: {
      public_id: String,
      url: String,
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
export default mongoose.model<ICategory>("Category", categorySchema);
