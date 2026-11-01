import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import examPaper from "../../model/exam/examPaper";
import chapter from "../../model/chapter";
import { findCatIdBySubSubSubCatId } from "../helper/helper";

class examPaperController {
  // The "question bank" is just every practice question a teacher has
  // already written while building chapter content for this subject —
  // no separate question store, so there's nothing new to keep in sync.
  async fetchQuestionBank(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subSubCategoryId = req.params.subSubCategoryId as string;
      if (!Types.ObjectId.isValid(subSubCategoryId)) {
        res.status(400).json({ success: false, message: "Invalid subject id" });
        return;
      }

      const filter: Record<string, any> = {
        subSubCategoryId,
        isDeleted: false,
      };
      if (req.user?.userRole === "teacher") {
        filter.createdBy = req.user.id;
      }

      const chapters = await chapter
        .find(filter)
        .select("chapterTitle chapterPractice");

      const questions = chapters.flatMap((doc: any) =>
        (doc.chapterPractice ?? []).map((practice: any) => ({
          questionId: practice._id?.toString(),
          chapterId: doc._id.toString(),
          chapterTitle: doc.chapterTitle,
          question: practice.question,
          option: practice.option ?? [],
          answer: practice.answer,
        })),
      );

      res.status(200).json({ success: true, data: questions });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async createPaper(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { title, subSubCategoryId, templateId, headerFields, sections } =
        req.body;

      if (!title?.trim() || !subSubCategoryId || !templateId) {
        res.status(400).json({
          success: false,
          message: "title, subSubCategoryId and templateId are required",
        });
        return;
      }

      const subSubCategory = await findCatIdBySubSubSubCatId(subSubCategoryId);
      if (!subSubCategory) {
        res.status(404).json({
          success: false,
          message: "Subject not found",
        });
        return;
      }
      const { categoryId, subCategoryId } = subSubCategory;

      const paper = await examPaper.create({
        title,
        categoryId,
        subCategoryId,
        subSubCategoryId,
        templateId,
        headerFields: headerFields ?? [],
        sections: sections ?? [],
        createdBy: req.user?.id,
      });

      res.status(201).json({ success: true, data: paper });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async fetchPapers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subSubCategoryId = req.query.subSubCategoryId as
        | string
        | undefined;

      const filter: Record<string, any> = { isDeleted: false };
      if (subSubCategoryId) filter.subSubCategoryId = subSubCategoryId;
      if (req.user?.userRole === "teacher") {
        filter.createdBy = req.user.id;
      }

      const papers = await examPaper
        .find(filter)
        .select("title subSubCategoryId templateId status createdAt updatedAt")
        .populate("subSubCategoryId", "name")
        .sort({ updatedAt: -1 });

      res.status(200).json({ success: true, data: papers });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async fetchPaperById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const filter: Record<string, any> = { _id: id, isDeleted: false };
      if (req.user?.userRole === "teacher") {
        filter.createdBy = req.user.id;
      }

      const paper = await examPaper.findOne(filter);
      if (!paper) {
        res.status(404).json({ success: false, message: "Paper not found" });
        return;
      }

      res.status(200).json({ success: true, data: paper });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updatePaper(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { title, headerFields, sections, status } = req.body;

      const filter: Record<string, any> = { _id: id, isDeleted: false };
      if (req.user?.userRole === "teacher") {
        filter.createdBy = req.user.id;
      }

      const updateFields: Record<string, any> = {};
      if (title !== undefined) updateFields.title = title;
      if (headerFields !== undefined) updateFields.headerFields = headerFields;
      if (sections !== undefined) updateFields.sections = sections;
      if (status !== undefined) updateFields.status = status;

      const paper = await examPaper.findOneAndUpdate(filter, updateFields, {
        new: true,
        runValidators: true,
      });
      if (!paper) {
        res.status(404).json({ success: false, message: "Paper not found" });
        return;
      }

      res.status(200).json({ success: true, data: paper });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deletePaper(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const filter: Record<string, any> = { _id: id };
      if (req.user?.userRole === "teacher") {
        filter.createdBy = req.user.id;
      }

      const paper = await examPaper.findOneAndUpdate(filter, {
        isDeleted: true,
      });
      if (!paper) {
        res.status(404).json({ success: false, message: "Paper not found" });
        return;
      }

      res
        .status(200)
        .json({ success: true, message: "Paper deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new examPaperController();
