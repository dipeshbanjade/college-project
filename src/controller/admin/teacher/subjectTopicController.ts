import { Request, Response, NextFunction } from "express";
import prisma from "../../../db/prismaClient";
import {
  checkCategoryValidation,
  findCatIdBySubSubSubCatId,
} from "../../helper/helper";

class subjectTopicController {
  async fetchAllChapter(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user?.id;
      const subjectId = req.body?.subSubCategoryId;

      if (!userId || !subjectId) {
        res.status(400).json({
          success: false,
          message: "UserId or Subject Id not found",
        });
        return;
      }

      const chapterBySubject = await prisma.chapter.findMany({
        where: {
          createdBy: userId,
          subSubCategoryId: Number(subjectId),
          isDeleted: false,
        },
        orderBy: { orderColumn: "asc" },
      });

      res.status(200).json({
        success: true,
        data: chapterBySubject,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async saveChapter(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user?.id;
      const {
        subSubCategoryId,
        chapterTitle,
        chapterDesc,
        chapterThumbnail,
        orderColumn,
      } = req.body;

      const errors: string[] = [];

      if (!userId) {
        errors.push("User not found");
      }

      errors.push(
        ...checkCategoryValidation({ subSubCategoryId }, ["subSubCategoryId"]),
      );

      if (!chapterTitle?.trim()) {
        errors.push("Chapter title should not be empty");
      }

      if (errors.length > 0) {
        res.status(400).json({
          success: false,
          message: errors,
        });
        return;
      }

      const subSubCategory = await findCatIdBySubSubSubCatId(
        Number(subSubCategoryId),
      );
      if (!subSubCategory) {
        res.status(404).json({
          success: false,
          message: "Sector and Grade not found",
        });
        return;
      }
      const { categoryId, subCategoryId } = subSubCategory;

      const saveData = await prisma.chapter.create({
        data: {
          createdBy: userId!,
          categoryId,
          subCategoryId,
          subSubCategoryId: Number(subSubCategoryId),
          chapterTitle,
          chapterDesc,
          chapterThumbnail,
          orderColumn,
        },
      });

      res.status(201).json({
        success: true,
        data: saveData,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateChapter(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid chapter id" });
        return;
      }
      const { chapterTitle, chapterDesc, chapterThumbnail, orderColumn } =
        req.body;

      if (!chapterTitle?.trim()) {
        res.status(400).json({
          success: false,
          message: "Chapter title should not be empty",
        });
        return;
      }

      const existing = await prisma.chapter.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "Chapter not found",
        });
        return;
      }

      const updatedChapter = await prisma.chapter.update({
        where: { id },
        data: { chapterTitle, chapterDesc, chapterThumbnail, orderColumn },
      });

      res.status(200).json({
        success: true,
        data: updatedChapter,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}
export default new subjectTopicController();
