import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";

class teacherSubjectController {
  async fetchGradeSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const catId = Number(req.params.catId);
      if (!Number.isInteger(catId)) {
        res.status(400).json({ success: false, message: "Invalid category id" });
        return;
      }

      const data = await prisma.subCategory.findMany({
        where: { categoryId: catId, isActive: true, isDeleted: false },
        select: {
          id: true,
          name: true,
          isActive: true,
          categoryId: true,
          subSubCategories: {
            where: { isActive: true, isDeleted: false },
            select: { id: true, name: true, isActive: true },
          },
        },
      });

      res.status(200).json({ success: true, data });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async assignTeacherInSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        userId,
        categoryId,
        categoryName,
        subCatId,
        subCatName,
        subjects,
      } = req.body;

      if (!userId || !categoryId || !categoryName || !subCatId || !subCatName) {
        res.status(400).json({
          success: false,
          message:
            "userId, categoryId, categoryName, subCatId and subCatName are required",
        });
        return;
      }

      if (!Array.isArray(subjects) || subjects.length === 0) {
        res.status(400).json({
          success: false,
          message: "At least one subject is required",
        });
        return;
      }

      const subsubCatIds = subjects.map((item: any) => Number(item.subsubCatId));
      const duplicateSubjectIds = subsubCatIds.filter(
        (id, index) => subsubCatIds.indexOf(id) !== index,
      );
      if (duplicateSubjectIds.length > 0) {
        res.status(409).json({
          success: false,
          message: "The same subject cannot be assigned twice for one grade",
        });
        return;
      }

      const userIdNum = Number(userId);
      const categoryIdNum = Number(categoryId);
      const subCatIdNum = Number(subCatId);

      // Scoped to this exact grade (subCatId): the same subject in a
      // different grade has its own subsubCatId, so it never conflicts here.
      const conflict = await prisma.assignMenuSubject.findFirst({
        where: {
          subsubCatId: { in: subsubCatIds },
          assignMenuGrade: {
            subCatId: subCatIdNum,
            assignMenuCategory: {
              teacherAssignment: {
                userId: { not: userIdNum },
                currentActive: true,
              },
            },
          },
        },
        include: {
          assignMenuGrade: {
            include: {
              assignMenuCategory: { include: { teacherAssignment: true } },
            },
          },
        },
      });

      if (conflict) {
        const conflictingTeacherId =
          conflict.assignMenuGrade.assignMenuCategory.teacherAssignment.userId;
        const conflictingTeacher = await prisma.user.findUnique({
          where: { id: conflictingTeacherId },
          select: { fullname: true },
        });
        const teacherName = conflictingTeacher?.fullname ?? "another teacher";
        res.status(409).json({
          success: false,
          message: `${subCatName} with ${conflict.subsubcatName} is already assigned to ${teacherName}`,
        });
        return;
      }

      const data = await prisma.$transaction(async (tx) => {
        const teacherAssignment = await tx.teacherAssignment.upsert({
          where: { userId: userIdNum },
          update: { currentActive: true },
          create: { userId: userIdNum, currentActive: true },
        });

        const assignMenuCategory = await tx.assignMenuCategory.upsert({
          where: {
            teacherAssignmentId_categoryId: {
              teacherAssignmentId: teacherAssignment.id,
              categoryId: categoryIdNum,
            },
          },
          update: { categoryName, isActive: true },
          create: {
            teacherAssignmentId: teacherAssignment.id,
            categoryId: categoryIdNum,
            categoryName,
            isActive: true,
          },
        });

        const assignMenuGrade = await tx.assignMenuGrade.upsert({
          where: {
            assignMenuCategoryId_subCatId: {
              assignMenuCategoryId: assignMenuCategory.id,
              subCatId: subCatIdNum,
            },
          },
          update: { subCatName, isActive: true },
          create: {
            assignMenuCategoryId: assignMenuCategory.id,
            subCatId: subCatIdNum,
            subCatName,
            isActive: true,
          },
        });

        await tx.assignMenuSubject.deleteMany({
          where: { assignMenuGradeId: assignMenuGrade.id },
        });
        await tx.assignMenuSubject.createMany({
          data: subjects.map((item: any) => ({
            assignMenuGradeId: assignMenuGrade.id,
            subsubCatId: Number(item.subsubCatId),
            subsubcatName: item.subsubcatName,
            isActive: true,
          })),
        });

        return tx.teacherAssignment.findUnique({
          where: { id: teacherAssignment.id },
          include: {
            categories: { include: { grades: { include: { subjects: true } } } },
          },
        });
      });

      res.status(200).json({
        success: true,
        message: "Teacher assignment saved successfully",
        data,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async fetchAllSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const data = await prisma.teacherAssignment.findMany({
        where: { currentActive: true },
        include: {
          categories: { include: { grades: { include: { subjects: true } } } },
        },
      });

      res.status(200).json({ success: true, data });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async removeTeacherAssignment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId, categoryId, subCatId } = req.body;

      if (!userId || !categoryId || !subCatId) {
        res.status(400).json({
          success: false,
          message: "userId, categoryId and subCatId are required",
        });
        return;
      }

      const grade = await prisma.assignMenuGrade.findFirst({
        where: {
          subCatId: Number(subCatId),
          assignMenuCategory: {
            categoryId: Number(categoryId),
            teacherAssignment: { userId: Number(userId) },
          },
        },
        select: { id: true, assignMenuCategoryId: true },
      });

      if (!grade) {
        res.status(404).json({
          success: false,
          message: "Teacher assignment was not found",
        });
        return;
      }

      await prisma.assignMenuGrade.delete({ where: { id: grade.id } });

      const remainingGrades = await prisma.assignMenuGrade.count({
        where: { assignMenuCategoryId: grade.assignMenuCategoryId },
      });
      if (remainingGrades === 0) {
        await prisma.assignMenuCategory.delete({
          where: { id: grade.assignMenuCategoryId },
        });
      }

      res.status(200).json({
        success: true,
        message: "Teacher assignment removed successfully",
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new teacherSubjectController();
