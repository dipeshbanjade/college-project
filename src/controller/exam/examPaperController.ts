import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";
import { findCatIdBySubSubSubCatId } from "../helper/helper";

const paperInclude = {
  headerFields: true,
  sections: {
    include: {
      questions: { include: { options: { orderBy: { order: "asc" as const } } } },
    },
  },
} as const;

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
      const subSubCategoryId = Number(req.params.subSubCategoryId);
      if (!Number.isInteger(subSubCategoryId)) {
        res.status(400).json({ success: false, message: "Invalid subject id" });
        return;
      }

      const chapterWhere: Record<string, any> = {
        subSubCategoryId,
        isDeleted: false,
      };
      if (req.user?.userRole === "teacher") {
        chapterWhere.createdBy = req.user.id;
      }

      const practices = await prisma.chapterPractice.findMany({
        where: { chapter: chapterWhere },
        include: {
          chapter: { select: { id: true, chapterTitle: true } },
          options: { orderBy: { order: "asc" } },
        },
      });

      const questions = practices.map((p) => ({
        questionId: p.id,
        chapterId: p.chapter.id,
        chapterTitle: p.chapter.chapterTitle,
        question: p.question,
        option: p.options.map((o) => o.optionText),
        answer: p.answer,
      }));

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

      const subSubCategory = await findCatIdBySubSubSubCatId(
        Number(subSubCategoryId),
      );
      if (!subSubCategory) {
        res.status(404).json({
          success: false,
          message: "Subject not found",
        });
        return;
      }
      const { categoryId, subCategoryId } = subSubCategory;

      const paper = await prisma.examPaper.create({
        data: {
          title,
          categoryId,
          subCategoryId,
          subSubCategoryId: Number(subSubCategoryId),
          templateId: Number(templateId),
          createdBy: req.user!.id,
          headerFields: {
            create: (headerFields ?? []).map((f: any) => ({ ...f })),
          },
          sections: {
            create: (sections ?? []).map((s: any) => ({
              sectionId: s.sectionId,
              title: s.title,
              numQuestions: s.numQuestions,
              marksPerQuestion: s.marksPerQuestion,
              questions: {
                create: (s.questions ?? []).map((q: any) => ({
                  questionId: q.questionId,
                  text: q.text,
                  answer: q.answer,
                  sourceQuestionId: q.sourceQuestionId
                    ? Number(q.sourceQuestionId)
                    : undefined,
                  options: {
                    create: (q.options ?? []).map(
                      (optionText: string, i: number) => ({
                        optionText,
                        order: i,
                      }),
                    ),
                  },
                })),
              },
            })),
          },
        },
        include: paperInclude,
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

      const where: Record<string, any> = { isDeleted: false };
      if (subSubCategoryId) where.subSubCategoryId = Number(subSubCategoryId);
      if (req.user?.userRole === "teacher") {
        where.createdBy = req.user.id;
      }

      const papers = await prisma.examPaper.findMany({
        where,
        select: {
          id: true,
          title: true,
          subSubCategoryId: true,
          templateId: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          subSubCategory: { select: { name: true } },
        },
        orderBy: { updatedAt: "desc" },
      });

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
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid paper id" });
        return;
      }
      const where: Record<string, any> = { id, isDeleted: false };
      if (req.user?.userRole === "teacher") {
        where.createdBy = req.user.id;
      }

      const paper = await prisma.examPaper.findFirst({
        where,
        include: paperInclude,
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

  async updatePaper(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid paper id" });
        return;
      }
      const { title, headerFields, sections, status } = req.body;

      const where: Record<string, any> = { id, isDeleted: false };
      if (req.user?.userRole === "teacher") {
        where.createdBy = req.user.id;
      }

      const existing = await prisma.examPaper.findFirst({ where });
      if (!existing) {
        res.status(404).json({ success: false, message: "Paper not found" });
        return;
      }

      const paper = await prisma.$transaction(async (tx) => {
        if (headerFields !== undefined) {
          await tx.examPaperHeaderField.deleteMany({ where: { paperId: id } });
        }
        if (sections !== undefined) {
          // cascades to questions and question options
          await tx.examPaperSection.deleteMany({ where: { paperId: id } });
        }

        await tx.examPaper.update({
          where: { id },
          data: {
            ...(title !== undefined && { title }),
            ...(status !== undefined && { status }),
            ...(headerFields !== undefined && {
              headerFields: {
                create: headerFields.map((f: any) => ({ ...f })),
              },
            }),
            ...(sections !== undefined && {
              sections: {
                create: sections.map((s: any) => ({
                  sectionId: s.sectionId,
                  title: s.title,
                  numQuestions: s.numQuestions,
                  marksPerQuestion: s.marksPerQuestion,
                  questions: {
                    create: (s.questions ?? []).map((q: any) => ({
                      questionId: q.questionId,
                      text: q.text,
                      answer: q.answer,
                      sourceQuestionId: q.sourceQuestionId
                        ? Number(q.sourceQuestionId)
                        : undefined,
                      options: {
                        create: (q.options ?? []).map(
                          (optionText: string, i: number) => ({
                            optionText,
                            order: i,
                          }),
                        ),
                      },
                    })),
                  },
                })),
              },
            }),
          },
        });

        return tx.examPaper.findUnique({ where: { id }, include: paperInclude });
      });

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
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid paper id" });
        return;
      }
      const where: Record<string, any> = { id };
      if (req.user?.userRole === "teacher") {
        where.createdBy = req.user.id;
      }

      const existing = await prisma.examPaper.findFirst({ where });
      if (!existing) {
        res.status(404).json({ success: false, message: "Paper not found" });
        return;
      }

      await prisma.examPaper.update({ where: { id }, data: { isDeleted: true } });

      res
        .status(200)
        .json({ success: true, message: "Paper deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new examPaperController();
