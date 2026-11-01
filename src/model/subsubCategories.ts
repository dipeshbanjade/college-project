import moongoose, { Schema, model } from "mongoose";
import { ISubSubCategory } from "../TInterface/interfaceList";
const subSubCategorySchema = new Schema<ISubSubCategory>(
  {
    name: {
      type: String,
      // required: [true, "SubSubCategory name is required"],
      // unique: true,
      trim: true,
    },
    subjectId: {
      type: moongoose.Schema.Types.ObjectId as any,
      ref: "Subject",
      required: [true, "Subject id is required"],
      trim: true,
    },
    description: {
      type: String,
      //   required: [true, "SubSubCategory description is required"],
      trim: true,
    },
    createdBy: {
      type: moongoose.Schema.Types.ObjectId as any,
      ref: "User",
      required: [true, "Creator's ID is required"],
      trim: true,
    },
    categoryId: {
      type: moongoose.Schema.Types.ObjectId as any,
      ref: "Category",
      required: [true, "Category ID is required"],
    },
    subCategoryId: {
      type: moongoose.Schema.Types.ObjectId as any,
      ref: "SubCategory",
      required: [true, "SubCategory ID is required"],
    },
    // subSubCategoryId: {
    //   type: moongoose.Schema.Types.ObjectId as any,
    //   ref: "SubSubCategory",
    //   required: [true, "SubSubCategory ID is required"],
    // },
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
export default model<ISubSubCategory>("SubSubCategory", subSubCategorySchema);
