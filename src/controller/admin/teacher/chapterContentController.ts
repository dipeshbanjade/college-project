import { Request, Response } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import chapter from "../../../model/chapter";

class chapterContentController {
  async getChapter(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId } = req.params;
      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }
      res.status(200).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async getContent(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId, contentId } = req.params;
      const chapterDoc = await chapter
        .findById(chapterId)
        .select("chapterContent");
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const contentItem = chapterDoc.chapterContent?.find(
        (item: any) => item._id?.toString() === contentId,
      );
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
      const { chapterId } = req.params;
      const { title, content } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Content title should not be empty",
        });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      (chapterDoc.chapterContent ??= []).push({ title, content } as any);
      await chapterDoc.save();

      res.status(201).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateContent(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId, itemId } = req.params;
      const { title, content } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Content title should not be empty",
        });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const item = (chapterDoc.chapterContent as any)?.id(itemId);
      if (!item) {
        res.status(404).json({ success: false, message: "Content not found" });
        return;
      }

      item.title = title;
      item.content = content;
      await chapterDoc.save();

      res.status(200).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addVideo(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId } = req.params;
      const { title, url, order } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Video URL should not be empty" });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      (chapterDoc.chapterVideo ??= []).push({
        title,
        videoLink: { url },
        order,
      });
      await chapterDoc.save();

      res.status(201).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateVideo(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId, itemId } = req.params;
      const { title, url, order } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Video URL should not be empty" });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const item = (chapterDoc.chapterVideo as any)?.id(itemId);
      if (!item) {
        res.status(404).json({ success: false, message: "Video not found" });
        return;
      }

      item.title = title;
      item.videoLink = { ...item.videoLink, url };
      item.order = order;
      await chapterDoc.save();

      res.status(200).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addPdf(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId } = req.params;
      const { title, url } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "PDF URL should not be empty" });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      (chapterDoc.chapterPdf ??= []).push({ title, file: { url } });
      await chapterDoc.save();

      res.status(201).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async uploadPdf(req: Request, res: Response): Promise<void> {
    try {
      const file = req.file;
      const { chapterId } = req.params;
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

      const chapterDoc = await chapter
        .findById(chapterId)
        .select("subCategoryId chapterPdf");
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const gradeDirectory = path.resolve(
        process.cwd(),
        "assets",
        "grades",
        chapterDoc.subCategoryId.toString(),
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
      (chapterDoc.chapterPdf ??= []).push({ title, file: { url } } as any);
      await chapterDoc.save();
      res.status(201).json({ success: true, data: chapterDoc, url });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async viewPdf(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId, itemId } = req.params;
      const chapterDoc = await chapter
        .findById(chapterId)
        .select("subCategoryId chapterPdf");
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }
      if (
        req.user?.userRole === "user" &&
        req.user.subcatId !== chapterDoc.subCategoryId.toString()
      ) {
        res.status(403).json({
          success: false,
          message: "This book is not available for your grade",
        });
        return;
      }
      const item = (chapterDoc.chapterPdf as any)?.id(itemId);
      if (!item?.file?.url) {
        res.status(404).json({ success: false, message: "Book not found" });
        return;
      }
      const assetPath = item.file.url.startsWith("http")
        ? new URL(item.file.url).pathname
        : item.file.url;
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
      const { chapterId, itemId } = req.params;
      const { title, url } = req.body;

      if (!url?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "PDF URL should not be empty" });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const item = (chapterDoc.chapterPdf as any)?.id(itemId);
      if (!item) {
        res.status(404).json({ success: false, message: "PDF not found" });
        return;
      }

      item.title = title;
      item.file = { ...item.file, url };
      await chapterDoc.save();

      res.status(200).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addAssignment(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId } = req.params;
      const { title, hint, deadline } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Assignment title should not be empty",
        });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      (chapterDoc.chapterAssignment ??= []).push({ title, hint, deadline });
      await chapterDoc.save();

      res.status(201).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateAssignment(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId, itemId } = req.params;
      const { title, hint, deadline } = req.body;

      if (!title?.trim()) {
        res.status(400).json({
          success: false,
          message: "Assignment title should not be empty",
        });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const item = (chapterDoc.chapterAssignment as any)?.id(itemId);
      if (!item) {
        res
          .status(404)
          .json({ success: false, message: "Assignment not found" });
        return;
      }

      item.title = title;
      item.hint = hint;
      item.deadline = deadline;
      await chapterDoc.save();

      res.status(200).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async addPractice(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId } = req.params;
      const { question, option, answer } = req.body;

      if (!question?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Question should not be empty" });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      (chapterDoc.chapterPractice ??= []).push({ question, option, answer });
      await chapterDoc.save();

      res.status(201).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updatePractice(req: Request, res: Response): Promise<void> {
    try {
      const { chapterId, itemId } = req.params;
      const { question, option, answer } = req.body;

      if (!question?.trim()) {
        res
          .status(400)
          .json({ success: false, message: "Question should not be empty" });
        return;
      }

      const chapterDoc = await chapter.findById(chapterId);
      if (!chapterDoc) {
        res.status(404).json({ success: false, message: "Chapter not found" });
        return;
      }

      const item = (chapterDoc.chapterPractice as any)?.id(itemId);
      if (!item) {
        res.status(404).json({ success: false, message: "Question not found" });
        return;
      }

      item.question = question;
      item.option = option;
      item.answer = answer;
      await chapterDoc.save();

      res.status(200).json({ success: true, data: chapterDoc });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new chapterContentController();
