import { Schema, model } from "mongoose";
import { IChapter } from "../TInterface/interfaceList";

const chapterSchema = new Schema<IChapter>(
  {
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator's ID is required"],
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category ID is required"],
    },
    subCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "SubCategory",
      required: [true, "SubCategory ID is required"],
    },
    subSubCategoryId: {
      type: Schema.Types.ObjectId,
      ref: "SubSubCategory",
    },
    chapterTitle: {
      type: String,
      required: [true, "Chapter title is required"],
    },
    chapterDesc: {
      type: String,
    },
    chapterThumbnail: {
      type: String,
    },
    orderColumn: {
      type: Number,
    },
    chapterContent: [
      {
        title: {
          type: String,
          required: [true, "Unit title is required"],
        },
        content: {
          type: String,
        },
      },
    ],
    chapterPdf: [
      {
        title: {
          type: String,
        },
        file: {
          public_id: {
            type: String,
          },
          url: {
            type: String,
          },
        },
      },
    ],
    chapterVideo: [
      {
        title: {
          type: String,
        },
        videoLink: {
          public_id: {
            type: String,
          },
          url: {
            type: String,
          },
        },
        order: {
          type: Number,
        },
      },
    ],
    chapterAssignment: [
      {
        title: {
          type: String,
        },
        hint: {
          type: String,
        },
        deadline: {
          type: Date,
        },
      },
    ],
    chapterPractice: [
      {
        question: {
          type: String,
        },
        option: [
          {
            type: String,
          },
        ],
        answer: {
          type: String,
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    isEnable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export default model<IChapter>("Chapter", chapterSchema);
