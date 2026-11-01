import { Request, Response, NextFunction } from "express";
import AssignmentSubmission from "../../model/assignmentSubmission";

class AssignmentSubmissionController {
  async submitAssignment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user?.id;
      const { chapterId, assignmentId, answerText } = req.body;

      if (!userId || !chapterId || !assignmentId || !answerText) {
        res.status(400).json({
          success: false,
          message: "chapterId, assignmentId and answerText are required",
        });
        return;
      }

      const submission = await AssignmentSubmission.findOneAndUpdate(
        { userId, assignmentId },
        { userId, chapterId, assignmentId, answerText, submittedAt: new Date() },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );

      res.status(200).json({
        success: true,
        message: "Assignment submitted successfully",
        data: submission,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getSubmission(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user?.id;
      const { assignmentId } = req.params;

      const submission = await AssignmentSubmission.findOne({ userId, assignmentId });

      res.status(200).json({
        success: true,
        data: submission,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

export default new AssignmentSubmissionController();
