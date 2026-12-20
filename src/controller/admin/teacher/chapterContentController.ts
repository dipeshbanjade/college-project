import { Request, Response } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import prisma from "../../../db/prismaClient";

export const chapterInclude = {
  contents: { orderBy: { order: "asc" as const } },
  pdfs: true,
  videos: { orderBy: { order: "asc" as const } },
  assignments: true,
  practices: { include: { options: { orderBy: { order: "asc" as const } } } },
  importantQuestions: true,
} as const;

export const mapChapter = (c: any) => ({
  ...c,
  chapterContent: c.contents,
  chapterPdf: c.pdfs,
  chapterVideo: c.videos,
  chapterAssignment: c.assignments,
  chapterPractice: c.practices.map((p: any) => ({
    id: p.id,
    question: p.question,
    answer: p.answer,
    option: p.options.map((o: any) => o.optionText),
  })),
  chapterImportantQuestion: c.importantQuestions,
});

class chapterContentController {
  async getChapter(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      if (!Number.isInteger(chapterId)) {
        res.status(400).json({ success: false, message: "Invalid chapter id" });
        return;
      }
      const chapterDoc = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }
      res.status(200).json({ success: true, data: mapChapter(chapterDoc) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async getContent(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const contentId = Number(req.params.contentId);
      if (!Number.isInteger(chapterId) || !Number.isInteger(contentId)) {
        res.status(400).json({ success: false, message: "Invalid id" });
        return;
      }

      const contentItem = await prisma.chapterContent.findFirst({
        where: { id: contentId, chapterId },
      });
      if (!contentItem) {
        res.status(404).json({ success: false, message: "Content not found" });
        return;
      }

      res.status(200).json({ success: true, data: contentItem });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addContent(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { title, content, order } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Content title should not be empty",
        });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      await prisma.chapterContent.create({
        data: { chapterId, title, content, order },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateContent(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const { title, content, order } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Content title should not be empty",
        });
        return;
      }

      const existing = await prisma.chapterContent.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Content not found" });
        return;
      }

      await prisma.chapterContent.update({
        where: { id: itemId },
        data: { title, content, order },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deleteContent(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);

      const existing = await prisma.chapterContent.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Content not found" });
        return;
      }

      await prisma.chapterContent.delete({ where: { id: itemId } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addVideo(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { title, url, order } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Video URL should not be empty" });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      await prisma.chapterVideo.create({
        data: { chapterId, title, videoLinkUrl: url, order },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateVideo(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const { title, url, order } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Video URL should not be empty" });
        return;
      }

      const existing = await prisma.chapterVideo.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Video not found" });
        return;
      }

      await prisma.chapterVideo.update({
        where: { id: itemId },
        data: { title, videoLinkUrl: url, order },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deleteVideo(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);

      const existing = await prisma.chapterVideo.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Video not found" });
        return;
      }

      await prisma.chapterVideo.delete({ where: { id: itemId } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addPdf(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { title, url } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "PDF URL should not be empty" });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      await prisma.chapterPdf.create({ data: { chapterId, title, fileUrl: url } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async uploadPdf(req: Request, res: Response): Promise<void> {
    try {
      const file = (req as any).file;
      const chapterId = Number(req.params.chapterId);
      const title = (req.body.title as string | undefined)?.trim();
      if (!file) {
        res.status(400).json({
          success: false,
          message: "Please upload a PDF, DOC, DOCX, or image",
        });
        return;
      }
      if (!title) {
        res
          .status(400)
          .json({ success: false, message: "Book title is required" });
        return;
      }

      const chapterDoc = await prisma.chapter.findUnique({
        where: { id: chapterId },
        select: { subCategoryId: true },
      });
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const gradeDirectory = path.resolve(
        process.cwd(),
        "assets",
        "grades",
        String(chapterDoc.subCategoryId),
      );
      await fs.mkdir(gradeDirectory, { recursive: true });
      const originalExtension = path.extname(file.originalname).toLowerCase();
      const safeExtension = [".pdf", ".png", ".jpg", ".jpeg", ".webp"].includes(
        originalExtension,
      )
        ? originalExtension
        : ".bin";
      const fileName = `${randomUUID()}${safeExtension}`;
      await fs.writeFile(path.join(gradeDirectory, fileName), file.buffer);

      const url = `${req.protocol}://${req.get("host")}/assets/grades/${chapterDoc.subCategoryId}/${fileName}`;
      await prisma.chapterPdf.create({ data: { chapterId, title, fileUrl: url } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });
      res.status(201).json({ success: true, data: mapChapter(updated), url });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async viewPdf(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const chapterDoc = await prisma.chapter.findUnique({
        where: { id: chapterId },
        select: { subCategoryId: true },
      });
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }
      if (
        req.user?.userRole === "user" &&
        req.user.subcatId !== chapterDoc.subCategoryId
      ) {
        res.status(403).json({
          success: false,
          message: "This book is not available for your grade",
        });
        return;
      }
      const item = await prisma.chapterPdf.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!item?.fileUrl) {
        res.status(404).json({ success: false, message: "Book not found" });
        return;
      }
      const assetPath = item.fileUrl.startsWith("http")
        ? new URL(item.fileUrl).pathname
        : item.fileUrl;
      const assetsRoot = path.resolve(process.cwd(), "assets");
      const filePath = path.resolve(process.cwd(), `.${assetPath}`);
      if (!filePath.startsWith(`${assetsRoot}${path.sep}`)) {
        res.status(400).json({ success: false, message: "Invalid book path" });
        return;
      }
      const extension = path.extname(filePath).toLowerCase();
      if ([".doc", ".docx"].includes(extension)) {
        res.status(415).json({
          success: false,
          message:
            "Word files are not supported in the book viewer. Convert the file to PDF.",
        });
        return;
      }
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "private, no-store");
      res.sendFile(filePath);
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updatePdf(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const { title, url } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "PDF URL should not be empty" });
        return;
      }

      const existing = await prisma.chapterPdf.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "PDF not found" });
        return;
      }

      await prisma.chapterPdf.update({
        where: { id: itemId },
        data: { title, fileUrl: url },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deletePdf(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);

      const existing = await prisma.chapterPdf.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "PDF not found" });
        return;
      }

      await prisma.chapterPdf.delete({ where: { id: itemId } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addAssignment(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { title, hint, deadline } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Assignment title should not be empty",
        });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      await prisma.chapterAssignment.create({
        data: {
          chapterId,
          title,
          hint,
          deadline: deadline ? new Date(deadline) : null,
        },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateAssignment(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const { title, hint, deadline } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Assignment title should not be empty",
        });
        return;
      }

      const existing = await prisma.chapterAssignment.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res
          .status(404)
          .json({ success: false, message: "Assignment not found" });
        return;
      }

      await prisma.chapterAssignment.update({
        where: { id: itemId },
        data: { title, hint, deadline: deadline ? new Date(deadline) : null },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deleteAssignment(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);

      const existing = await prisma.chapterAssignment.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res
          .status(404)
          .json({ success: false, message: "Assignment not found" });
        return;
      }

      await prisma.chapterAssignment.delete({ where: { id: itemId } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      // Learner submissions reference this assignment and aren't cascade-
      // deleted — surface that as a clear message instead of a 500.
      if (error.code === "P2003" || error.code === "P2014") {
        res.status(409).json({
          success: false,
          message:
            "Cannot delete: learners have already submitted this assignment.",
        });
        return;
      }
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addPractice(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { question, option, answer } = req.body;

      if (!question?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Question should not be empty" });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const options: string[] = Array.isArray(option) ? option : [];
      await prisma.chapterPractice.create({
        data: {
          chapterId,
          question,
          answer,
          ...(options.length
            ? {
                options: {
                  create: options.map((optionText, i) => ({
                    optionText,
                    order: i,
                  })),
                },
              }
            : {}),
        },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updatePractice(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const { question, option, answer } = req.body;

      if (!question?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Question should not be empty" });
        return;
      }

      const existing = await prisma.chapterPractice.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Question not found" });
        return;
      }

      const options: string[] = Array.isArray(option) ? option : [];
      const ops: any[] = [
        prisma.chapterPractice.update({
          where: { id: itemId },
          data: { question, answer },
        }),
        prisma.chapterPracticeOption.deleteMany({ where: { practiceId: itemId } }),
      ];
      if (options.length) {
        ops.push(
          prisma.chapterPracticeOption.createMany({
            data: options.map((optionText, i) => ({
              practiceId: itemId,
              optionText,
              order: i,
            })),
          }),
        );
      }
      await prisma.$transaction(ops);

      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deletePractice(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);

      const existing = await prisma.chapterPractice.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Question not found" });
        return;
      }

      // Options cascade-delete at the DB level (onDelete: Cascade); any exam
      // paper question sourced from this practice question keeps its own
      // copy and just loses the back-reference (onDelete: SetNull).
      await prisma.chapterPractice.delete({ where: { id: itemId } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // Bulk-import from the Excel/CSV practice-question template — one
  // transaction so a partially-bad file never leaves half its questions
  // saved. Each question is validated the same way the single-add endpoint
  // validates one: a non-empty question and exactly 4 non-empty options.
  async bulkAddPractice(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { questions } = req.body;

      if (!Array.isArray(questions) || questions.length === 0) {
        res
          .status(400)
          .json({ success: false, message: "No questions to import" });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      for (const [i, q] of questions.entries()) {
        const options: string[] = Array.isArray(q?.option) ? q.option : [];
        if (!q?.question?.trim() || options.filter(Boolean).length !== 4) {
          res.status(400).json({
            success: false,
            message: `Row ${i + 1}: question and all 4 options are required`,
          });
          return;
        }
      }

      await prisma.$transaction(
        questions.map((q: any) =>
          prisma.chapterPractice.create({
            data: {
              chapterId,
              question: q.question,
              answer: q.answer,
              options: {
                create: q.option.map((optionText: string, i: number) => ({
                  optionText,
                  order: i,
                })),
              },
            },
          }),
        ),
      );

      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addImportantQuestion(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { question, answer } = req.body;

      if (!question?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Question should not be empty" });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      await prisma.chapterImportantQuestion.create({
        data: { chapterId, question, answer },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateImportantQuestion(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);
      const { question, answer } = req.body;

      if (!question?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Question should not be empty" });
        return;
      }

      const existing = await prisma.chapterImportantQuestion.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Question not found" });
        return;
      }

      await prisma.chapterImportantQuestion.update({
        where: { id: itemId },
        data: { question, answer },
      });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deleteImportantQuestion(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const itemId = Number(req.params.itemId);

      const existing = await prisma.chapterImportantQuestion.findFirst({
        where: { id: itemId, chapterId },
      });
      if (!existing) {
        res.status(404).json({ success: false, message: "Question not found" });
        return;
      }

      await prisma.chapterImportantQuestion.delete({ where: { id: itemId } });
      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(200).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // Bulk-import from the Excel/CSV important-question template — one
  // transaction so a partially-bad file never leaves half its questions saved.
  async bulkAddImportantQuestion(req: Request, res: Response): Promise<void> {
    try {
      const chapterId = Number(req.params.chapterId);
      const { questions } = req.body;

      if (!Array.isArray(questions) || questions.length === 0) {
        res
          .status(400)
          .json({ success: false, message: "No questions to import" });
        return;
      }

      const chapterExists = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      if (!chapterExists) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      for (const [i, q] of questions.entries()) {
        if (!q?.question?.trim()) {
          res.status(400).json({
            success: false,
            message: `Row ${i + 1}: question is required`,
          });
          return;
        }
      }

      await prisma.$transaction(
        questions.map((q: any) =>
          prisma.chapterImportantQuestion.create({
            data: { chapterId, question: q.question, answer: q.answer },
          }),
        ),
      );

      const updated = await prisma.chapter.findUnique({
        where: { id: chapterId },
        include: chapterInclude,
      });

      res.status(201).json({ success: true, data: mapChapter(updated) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new chapterContentController();
