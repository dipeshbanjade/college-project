import prisma from "../../db/prismaClient";
import { NextFunction, Request, Response } from "express";
import { getUserSubjectList } from "../helper/helper";
import {
  chapterInclude,
  mapChapter,
} from "../admin/teacher/chapterContentController";
import { computeLiveClassStatus } from "../../utils/liveClassStatus";

class learnerController {
  async learnerInitData(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const requestedSubjectId = req.query?.subjectId as string | undefined;
      const userId = req.user?._id;
      const catId = req.user?.catId;
      const subcatId = req.user?.subcatId;

      if (!catId || !subcatId || !userId) {
        res.status(400).json({
          success: false,
          message:
            "Incomplete registration, sector or subcategory selection missing",
        });
        return;
      }

      // Every subject offered in the learner's grade, not just the ones
      // they picked during onboarding — that's what the "switch subject"
      // dropdown on the dashboard lets them browse.
      const subjectList = await getUserSubjectList(catId, subcatId);

      let selectedSubjectId = requestedSubjectId;
      if (!selectedSubjectId && subjectList.length) {
        // Default to the first subject (in the dropdown's own order) that
        // actually has chapters — landing on an empty subject just because
        // it's alphabetically first makes the dashboard look broken.
        const subjectIds = subjectList.map((s) => s.id);
        const chapterCounts = await prisma.chapter.groupBy({
          by: ["subSubCategoryId"],
          where: {
            categoryId: catId,
            subCategoryId: subcatId,
            subSubCategoryId: { in: subjectIds },
            isDeleted: false,
          },
          _count: { id: true },
        });
        const idsWithContent = new Set(
          chapterCounts.map((c) => c.subSubCategoryId),
        );
        const firstWithContent = subjectList.find((s) =>
          idsWithContent.has(s.id),
        );
        selectedSubjectId = (firstWithContent ?? subjectList[0])?.id?.toString();
      }

      if (selectedSubjectId) {
        prisma.subjectAccessLog
          .create({
            data: {
              userId: Number(userId),
              subSubCategoryId: Number(selectedSubjectId),
            },
          })
          .catch((error: unknown) =>
            console.log("Failed to log subject access", error),
          );
      }

      const chapters = await prisma.chapter.findMany({
        where: {
          categoryId: catId,
          subCategoryId: subcatId,
          isDeleted: false,
          ...(selectedSubjectId && {
            subSubCategoryId: Number(selectedSubjectId),
          }),
        },
        include: chapterInclude,
      });

      res.status(200).json({
        success: true,
        data: {
          subjectList,
          selectedSubjectId,
          chapters: chapters.map(mapChapter),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getUpcomingLiveClasses(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const catId = req.user?.catId;
      const subcatId = req.user?.subcatId;
      const subsubCatIds = req.user?.subsubCatId ?? [];

      if (!catId || !subcatId) {
        res.status(400).json({
          success: false,
          message:
            "Incomplete registration, sector or subcategory selection missing",
        });
        return;
      }

      const liveClasses = await prisma.liveClass.findMany({
        where: {
          categoryId: catId,
          subCategoryId: subcatId,
          ...(subsubCatIds.length && {
            subSubCategoryId: { in: subsubCatIds },
          }),
          status: { not: "cancelled" },
          endTime: { gte: new Date() },
        },
        orderBy: { startTime: "asc" },
        take: 10,
        include: {
          teacher: { select: { fullname: true } },
          subSubCategory: { select: { name: true } },
        },
      });

      const now = new Date();
      res.status(200).json({
        success: true,
        data: liveClasses.map((lc) => ({
          id: lc.id,
          title: lc.title,
          teacherName: lc.teacher.fullname,
          subjectName: lc.subSubCategory.name,
          startTime: lc.startTime,
          endTime: lc.endTime,
          meetLink: lc.meetLink,
          status: computeLiveClassStatus(now, lc.startTime, lc.endTime, lc.status),
        })),
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}
export default new learnerController();
