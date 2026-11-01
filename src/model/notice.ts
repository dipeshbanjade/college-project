import { Schema, model, Types } from "mongoose";

export interface INotice {
  title: string;
  description: string;
  image?: string;
  video?: string;
  tag: "all" | "grade";
  gradeId?: Types.ObjectId;
  startDate?: Date;
  endDate?: Date;
  createdBy: Types.ObjectId;
  authorName: string;
  authorRole: "sup" | "teacher";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const noticeSchema = new Schema<INotice>(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    image: { type: String, trim: true },
    video: { type: String, trim: true },
    tag: { type: String, enum: ["all", "grade"], required: true },
    gradeId: { type: Schema.Types.ObjectId, ref: "SubCategory" },
    startDate: { type: Date },
    endDate: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true },
    authorRole: { type: String, enum: ["sup", "teacher"], required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

noticeSchema.index({ isActive: 1, tag: 1, gradeId: 1, createdAt: -1 });

export default model<INotice>("Notice", noticeSchema);
