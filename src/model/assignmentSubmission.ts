import mongoose, { Schema } from "mongoose";

const assignmentSubmissionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    chapterId: {
      type: Schema.Types.ObjectId,
      ref: "Chapter",
      required: true,
    },
    assignmentId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    answerText: {
      type: String,
      required: [true, "Answer text is required"],
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

// One submission per user per assignment; resubmitting overwrites it.
assignmentSubmissionSchema.index({ userId: 1, assignmentId: 1 }, { unique: true });

export default mongoose.model("AssignmentSubmission", assignmentSubmissionSchema);
