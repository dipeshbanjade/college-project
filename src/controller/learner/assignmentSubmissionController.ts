import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";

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

      const assignmentIdNum = Number(assignmentId);
      const submission = await prisma.assignmentSubmission.upsert({
        where: { userId_assignmentId: { userId, assignmentId: assignmentIdNum } },
        update: {
          chapterId: Number(chapterId),
          answerText,
          submittedAt: new Date(),
        },
        create: {
          userId,
          chapterId: Number(chapterId),
          assignmentId: assignmentIdNum,
          answerText,
          submittedAt: new Date(),
        },
      });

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
      const assignmentId = Number(req.params.assignmentId);

      if (!userId || !Number.isInteger(assignmentId)) {
        res.status(400).json({ success: false, message: "Invalid request" });
        return;
      }

      const submission = await prisma.assignmentSubmission.findUnique({
        where: { userId_assignmentId: { userId, assignmentId } },
      });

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
