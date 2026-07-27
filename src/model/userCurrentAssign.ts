import { Schema, model, Types } from "mongoose";
import { IUserCurrentAssign } from "../TInterface/interfaceList";

const userCurrentAssignSchema = new Schema<IUserCurrentAssign>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    assignMenu: [
      {
        categoryId: {
          type: Schema.Types.ObjectId,
          ref: "Category",
          required: [true, "Category ID is required"],
        },
        categoryName: {
          type: String,
          required: [true, "Category name is required"],
        },
        isActive: {
          type: Boolean,
          default: true,
        },
        submenu: [
          {
            subCatId: {
              type: Schema.Types.ObjectId,
              ref: "SubCategory",
              required: [true, "SubCategory ID is required"],
            },
            subCatName: {
              type: String,
              required: [true, "SubCategory name is required"],
            },
            isActive: {
              type: Boolean,
              default: true,
            },
            subjectMenu: [
              {
                subsubCatId: {
                  type: Schema.Types.ObjectId,
                  ref: "SubSubCategory",
                  required: [true, "SubSubCategory ID is required"],
                },
                subsubcatName: {
                  type: String,
                  required: [true, "SubSubCategory name is required"],
                },
                isActive: {
                  type: Boolean,
                  default: true,
                },
              },
            ],
          },
        ],
      },
    ],
    currentActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export default model<IUserCurrentAssign>(
  "UserCurrentAssign",
  userCurrentAssignSchema,
);
