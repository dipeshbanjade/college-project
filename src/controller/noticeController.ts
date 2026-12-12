import { NextFunction, Request, Response } from "express";
import prisma from "../db/prismaClient";

class NoticeController {
  async listForLearner(req: Request, res: Response, next: NextFunction) {
    try {
      const now = new Date();
      const notices = await prisma.notice.findMany({
        where: {
          isActive: true,
          AND: [
            { OR: [{ startDate: null }, { startDate: { lte: now } }] },
            { OR: [{ endDate: null }, { endDate: { gte: now } }] },
          ],
          OR: [
            { tag: "all" },
            { tag: "grade", gradeId: req.user?.subcatId ?? undefined },
          ],
        },
        include: { grade: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      });
      res.status(200).json({ success: true, data: notices });
    } catch (error) {
      next(error);
    }
  }

  async listForManager(req: Request, res: Response, next: NextFunction) {
    try {
      const where =
        req.user?.userRole === "teacher"
          ? { createdBy: req.user.id, isActive: true }
          : { isActive: true };
      const notices = await prisma.notice.findMany({
        where,
        include: { grade: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      });
      res.status(200).json({ success: true, data: notices });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        title,
        description,
        image,
        video,
        tag,
        gradeId,
        startDate,
        endDate,
      } = req.body;
      if (
        !title?.trim() ||
        !description?.trim() ||
        !["all", "grade"].includes(tag)
      ) {
        res.status(400).json({
          success: false,
          message: "Title, description and a valid tag are required",
        });
        return;
      }
      if (
        tag === "grade" &&
        (!gradeId || !Number.isInteger(Number(gradeId)))
      ) {
        res.status(400).json({
          success: false,
          message: "A valid grade is required for a grade notice",
        });
        return;
      }
      if (tag === "all" && req.user?.userRole !== "sup") {
        res.status(403).json({
          success: false,
          message: "Only superadmin can post notices for all learners",
        });
        return;
      }
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        res.status(400).json({
          success: false,
          message: "End date must be after start date",
        });
        return;
      }
      const authorRole = req.user?.userRole === "sup" ? "sup" : "teacher";
      const notice = await prisma.notice.create({
        data: {
          title: title.trim(),
          description: description.trim(),
          image,
          video,
          tag,
          gradeId: tag === "grade" ? Number(gradeId) : undefined,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
          createdBy: req.user!.id,
          authorName: req.user!.fullname,
          authorRole,
        },
      });
      res.status(201).json({ success: true, data: notice });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid notice id" });
        return;
      }
      const baseWhere =
        req.user?.userRole === "teacher"
          ? { id, createdBy: req.user.id }
          : { id };
      const {
        title,
        description,
        image,
        video,
        tag,
        gradeId,
        startDate,
        endDate,
      } = req.body;
      if (tag === "all" && req.user?.userRole !== "sup") {
        res.status(403).json({
          success: false,
          message: "Only superadmin can use the all learners tag",
        });
        return;
      }
      if (
        tag === "grade" &&
        (!gradeId || !Number.isInteger(Number(gradeId)))
      ) {
        res.status(400).json({
          success: false,
          message: "A valid grade is required for a grade notice",
        });
        return;
      }
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        res.status(400).json({
          success: false,
          message: "End date must be after start date",
        });
        return;
      }

      const existing = await prisma.notice.findFirst({ where: baseWhere });
      if (!existing) {
        res.status(404).json({ success: false, message: "Notice not found" });
        return;
      }

      const notice = await prisma.notice.update({
        where: { id },
        data: {
          title,
          description,
          image,
          video,
          tag,
          gradeId: tag === "grade" ? Number(gradeId) : undefined,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
        },
        include: { grade: { select: { name: true } } },
      });
      res.status(200).json({ success: true, data: notice });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid notice id" });
        return;
      }
      const baseWhere =
        req.user?.userRole === "teacher"
          ? { id, createdBy: req.user.id }
          : { id };

      const existing = await prisma.notice.findFirst({ where: baseWhere });
      if (!existing) {
        res.status(404).json({ success: false, message: "Notice not found" });
        return;
      }

      await prisma.notice.update({ where: { id }, data: { isActive: false } });
      res
        .status(200)
        .json({ success: true, message: "Notice deleted successfully" });
    } catch (error) {
      next(error);
    }
  }
}

export default new NoticeController();
