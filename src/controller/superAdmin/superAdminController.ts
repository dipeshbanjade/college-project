import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";

class superAdminController {
  async saveSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subjectName = (req.body?.subjectName as string)?.trim();
      if (!subjectName || subjectName.length < 3) {
        res.status(400).json({
          success: false,
          message: "subject name required at least more than 3 character",
        });
        return;
      }

      const isExists = await prisma.subject.findFirst({
        where: { subjectName, isDeleted: false },
      });

      if (isExists) {
        res.status(409).json({
          success: false,
          message: "subject name found duplicated",
        });
        return;
      }

      const saveData = await prisma.subject.create({
        data: {
          subjectName,
          isDeleted: false,
          isActive: true,
          createdBy: req?.user?._id ? String(req.user._id) : undefined,
        },
      });

      res.status(201).json({
        success: true,
        message: `Subject created: ${subjectName}`,
        data: saveData,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async editSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subjectId = Number(req.params.id);
      const subjectName = (req.body?.subjectName as string)?.trim();

      if (!Number.isInteger(subjectId)) {
        res.status(400).json({ success: false, message: "Invalid subject id" });
        return;
      }
      if (!subjectName || subjectName.length < 3) {
        res.status(400).json({
          success: false,
          message: "Subject name must be at least 3 characters",
        });
        return;
      }

      const duplicate = await prisma.subject.findFirst({
        where: { id: { not: subjectId }, subjectName, isDeleted: false },
      });
      if (duplicate) {
        res.status(409).json({
          success: false,
          message: "Subject name found duplicated",
        });
        return;
      }

      const existing = await prisma.subject.findFirst({
        where: { id: subjectId, isDeleted: false },
      });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "Subject not found",
        });
        return;
      }

      const updatedSubject = await prisma.subject.update({
        where: { id: subjectId },
        data: { subjectName },
      });

      res.status(200).json({
        success: true,
        message: `Subject updated: ${subjectName}`,
        data: updatedSubject,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async fetchSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req?.query?.page as string) || 1;
      const limit = parseInt(req?.query?.limit as string) || 20;
      const skip = (page - 1) * limit;
      const searchQuery = req?.query?.search as string;
      const withPagination = req?.query?.withPagination as string;

      // lightweight list (e.g. for dropdowns) — no pagination applied
      if (withPagination === "true") {
        const subjects = await prisma.subject.findMany({
          where: { isActive: true, isDeleted: false },
          select: { id: true, subjectName: true },
          orderBy: { subjectName: "asc" },
        });
        res.status(200).json({
          success: true,
          data: subjects,
        });
        return;
      }

      const where: any = { isDeleted: false };
      if (searchQuery) {
        where.subjectName = { contains: searchQuery };
      }

      const [data, total] = await prisma.$transaction([
        prisma.subject.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.subject.count({ where }),
      ]);

      res.status(200).json({
        success: true,
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

export default new superAdminController();
