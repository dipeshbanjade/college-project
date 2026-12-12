import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";

class allCategoriesController {
  async getAllCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const searchQuery = req.query.search as string;
      const skip = (page - 1) * limit;

      const where: any = { isDeleted: false };
      if (searchQuery) {
        where.name = { contains: searchQuery };
      }
      const total = await prisma.category.count({ where });
      const totalPages = Math.ceil(total / limit);

      const categories = await prisma.category.findMany({
        where,
        skip,
        take: limit,
      });
      res.status(200).json({
        success: true,
        data: categories,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async saveCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { name, description } = req.body;
      const createdBy = String(req.user!.id);
      if (!name || !description) {
        res.status(400).json({
          success: false,
          message: "Name and description are required",
        });
        return;
      }
      const existingCategory = await prisma.category.findFirst({
        where: { name },
      });
      if (existingCategory) {
        res.status(400).json({
          success: false,
          message: "Category with this name already exists",
        });
        return;
      }

      const saveCategory = await prisma.category.create({
        data: {
          name,
          description,
          createdBy,
        },
      });
      res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: saveCategory,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async editCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid category id" });
        return;
      }
      const { name, description } = req.body;
      if (!name && !description) {
        res.status(400).json({
          success: false,
          message: "Name or description is required",
        });
        return;
      }
      if (name) {
        const existingCategory = await prisma.category.findFirst({
          where: { name, id: { not: id } },
        });
        if (existingCategory) {
          res.status(400).json({
            success: false,
            message: "Category with this name already exists",
          });
          return;
        }
      }
      const existing = await prisma.category.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "Category not found",
        });
        return;
      }
      const updatedCategory = await prisma.category.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description && { description }),
        },
      });
      res.status(200).json({
        success: true,
        message: "Category updated successfully",
        data: updatedCategory,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid category id" });
        return;
      }
      const existing = await prisma.category.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "Category not found",
        });
        return;
      }
      await prisma.category.update({
        where: { id },
        data: { isDeleted: true, isActive: false },
      });
      res.status(200).json({
        success: true,
        message: "Category deleted successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async fetchAllSubCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;
      const searchQuery = req.query.search as string;
      const categoryId = req.query.categoryId as string | undefined;
      const where: any = { isDeleted: false };
      if (searchQuery) {
        where.name = { contains: searchQuery };
      }
      if (categoryId) {
        if (!Number.isInteger(Number(categoryId))) {
          res.status(400).json({ success: false, message: "Invalid category id" });
          return;
        }
        where.categoryId = Number(categoryId);
      }

      const total = await prisma.subCategory.count({ where });
      const totalPages = Math.ceil(total / limit);
      const subcat = await prisma.subCategory.findMany({
        where,
        skip,
        take: limit,
      });
      res.status(200).json({
        success: true,
        data: subcat,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async saveSubCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { name, description, categoryId } = req.body;
      const createdBy = req.user!.id;
      if (!name || !description || !categoryId) {
        res.status(400).json({
          success: false,
          message: "Name, description and categoryId are required",
        });
        return;
      }
      const categoryIdNum = Number(categoryId);
      if (!Number.isInteger(categoryIdNum)) {
        res.status(400).json({ success: false, message: "Invalid category id" });
        return;
      }
      const existingCategory = await prisma.subCategory.findFirst({
        where: { name },
      });
      if (existingCategory) {
        res.status(400).json({
          success: false,
          message: "SubCategory with this name already exists",
        });
        return;
      }
      const saveSubCategory = await prisma.subCategory.create({
        data: { name, description, createdBy, categoryId: categoryIdNum },
      });
      res.status(201).json({
        success: true,
        message: "SubCategory created successfully",
        data: saveSubCategory,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async editSubCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid subcategory id" });
        return;
      }
      const { name, description, categoryId } = req.body;
      if (!name && !description && !categoryId) {
        res.status(400).json({
          success: false,
          message: "Name, description or categoryId is required",
        });
        return;
      }
      if (name) {
        const existingSubCategory = await prisma.subCategory.findFirst({
          where: { name, id: { not: id } },
        });
        if (existingSubCategory) {
          res.status(400).json({
            success: false,
            message: "SubCategory with this name already exists",
          });
          return;
        }
      }
      const existing = await prisma.subCategory.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "SubCategory not found",
        });
        return;
      }
      const updatedSubCategory = await prisma.subCategory.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description && { description }),
          ...(categoryId !== undefined && { categoryId: Number(categoryId) }),
        },
      });
      res.status(200).json({
        success: true,
        message: "SubCategory updated successfully",
        data: updatedSubCategory,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteSubCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid subcategory id" });
        return;
      }
      const existing = await prisma.subCategory.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "SubCategory not found",
        });
        return;
      }
      await prisma.subCategory.update({
        where: { id },
        data: { isDeleted: true, isActive: false },
      });
      res.status(200).json({
        success: true,
        message: "SubCategory deleted successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async saveSubSubCategory(req: Request, res: Response): Promise<void> {
    try {
      const {
        name,
        description,
        categoryId,
        subCategoryId,
        subjectId,
        googleMeetEnabled,
      } = req.body;
      const createdBy = req.user!.id;
      if (
        !name ||
        !description ||
        !categoryId ||
        !subCategoryId ||
        !subjectId
      ) {
        res.status(400).json({
          success: false,
          message:
            "Name, description, categoryId and subCategoryId, subject Id  are required",
        });
        return;
      }
      const categoryIdNum = Number(categoryId);
      const subCategoryIdNum = Number(subCategoryId);
      const subjectIdNum = Number(subjectId);
      if (
        !Number.isInteger(categoryIdNum) ||
        !Number.isInteger(subCategoryIdNum) ||
        !Number.isInteger(subjectIdNum)
      ) {
        res.status(400).json({ success: false, message: "Invalid id provided" });
        return;
      }
      const existingSubSubCategory = await prisma.subSubCategory.findFirst({
        where: { subCategoryId: subCategoryIdNum, subjectId: subjectIdNum },
      });
      if (existingSubSubCategory) {
        res.status(400).json({
          success: false,
          message: "Subject already exists",
        });
        return;
      }
      const saveSubSubCategory = await prisma.subSubCategory.create({
        data: {
          name,
          description,
          createdBy,
          categoryId: categoryIdNum,
          subCategoryId: subCategoryIdNum,
          subjectId: subjectIdNum,
          ...(typeof googleMeetEnabled === "boolean" && { googleMeetEnabled }),
        },
      });
      res.status(201).json({
        success: true,
        message: "SubSubCategory created successfully",
        data: saveSubSubCategory,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async editSubSubCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res
          .status(400)
          .json({ success: false, message: "Invalid subsubcategory id" });
        return;
      }
      const {
        name,
        description,
        categoryId,
        subCategoryId,
        subjectId,
        googleMeetEnabled,
      } = req.body;
      const hasGoogleMeetToggle = typeof googleMeetEnabled === "boolean";
      if (
        !name &&
        !description &&
        !categoryId &&
        !subCategoryId &&
        !subjectId &&
        !hasGoogleMeetToggle
      ) {
        res.status(400).json({
          success: false,
          message: "Name, description, categoryId or subCategoryId is required",
        });
        return;
      }
      const current = await prisma.subSubCategory.findUnique({ where: { id } });
      if (!current) {
        res.status(404).json({
          success: false,
          message: "SubSubCategory not found",
        });
        return;
      }

      if (name) {
        const existingSubSubCategory = await prisma.subSubCategory.findFirst({
          where: {
            id: { not: id },
            name,
            subCategoryId:
              subCategoryId !== undefined
                ? Number(subCategoryId)
                : current.subCategoryId,
            subjectId:
              subjectId !== undefined ? Number(subjectId) : current.subjectId,
            isDeleted: false,
          },
        });
        if (existingSubSubCategory) {
          res.status(400).json({
            success: false,
            message: "SubSubCategory with this name already exists",
          });
          return;
        }
      }
      const updatedSubSubCategory = await prisma.subSubCategory.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description && { description }),
          ...(categoryId !== undefined && { categoryId: Number(categoryId) }),
          ...(subCategoryId !== undefined && {
            subCategoryId: Number(subCategoryId),
          }),
          ...(subjectId !== undefined && { subjectId: Number(subjectId) }),
          ...(hasGoogleMeetToggle && { googleMeetEnabled }),
        },
      });
      res.status(200).json({
        success: true,
        message: "SubSubCategory updated successfully",
        data: updatedSubSubCategory,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteSubSubCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res
          .status(400)
          .json({ success: false, message: "Invalid subsubcategory id" });
        return;
      }
      const existing = await prisma.subSubCategory.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "SubSubCategory not found",
        });
        return;
      }
      await prisma.subSubCategory.update({
        where: { id },
        data: { isDeleted: true, isActive: false },
      });
      res.status(200).json({
        success: true,
        message: "SubSubCategory deleted successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Superadmin report: enrolled-learner count + browse count per course
  // (SubSubCategory), sortable by either metric and searchable by name.
  async fetchSubjectReport(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;
      const searchQuery = req.query.search as string | undefined;
      const sortBy = (req.query.sortBy as string) || "popular";

      const where: any = { isDeleted: false };
      if (searchQuery) {
        where.OR = [
          { name: { contains: searchQuery } },
          { subject: { subjectName: { contains: searchQuery } } },
        ];
      }

      const subSubCategories = await prisma.subSubCategory.findMany({
        where,
        select: {
          id: true,
          name: true,
          category: { select: { id: true, name: true } },
          subCategory: { select: { id: true, name: true } },
          subject: { select: { id: true, subjectName: true } },
          _count: { select: { userLinks: true, accessLogs: true } },
        },
      });

      const report = subSubCategories.map((item) => ({
        id: item.id,
        courseName: item.name || item.subject?.subjectName || "Untitled",
        categoryName: item.category?.name ?? "-",
        subCategoryName: item.subCategory?.name ?? "-",
        subjectName: item.subject?.subjectName ?? "-",
        enrolledCount: item._count.userLinks,
        browseCount: item._count.accessLogs,
      }));

      report.sort((a, b) => {
        if (sortBy === "enrolled") return b.enrolledCount - a.enrolledCount;
        if (sortBy === "browsed") return b.browseCount - a.browseCount;
        return (
          b.enrolledCount + b.browseCount - (a.enrolledCount + a.browseCount)
        );
      });

      const total = report.length;
      const totalPages = Math.ceil(total / limit) || 1;

      res.status(200).json({
        success: true,
        data: report.slice(skip, skip + limit),
        pagination: { page, limit, total, totalPages },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Returns only the categories/grades/subjects assigned to the logged-in teacher.
  async fetchTeacherMenu(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const teacherId = req.user?.id;
      if (!teacherId) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const assignment = await prisma.teacherAssignment.findFirst({
        where: { userId: teacherId, currentActive: true },
        include: {
          categories: {
            include: {
              grades: {
                include: {
                  subjects: {
                    include: {
                      subSubCategory: { select: { googleMeetEnabled: true } },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const assignMenu = (assignment?.categories ?? []).map((category) => ({
        ...category,
        grades: category.grades.map((grade) => ({
          ...grade,
          subjects: grade.subjects.map((subject) => ({
            ...subject,
            googleMeetEnabled: subject.subSubCategory?.googleMeetEnabled ?? false,
          })),
        })),
      }));

      res.status(200).json({
        success: true,
        assignMenu,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async fetchSubSubCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req?.query?.page as string) || 1;
      const limit = parseInt(req?.query?.limit as string) || 20;
      const skip = (page - 1) * limit;
      const searchQuery = req?.query?.search as string;
      const subCategoryId = req?.query?.subCategoryId as string | undefined;
      const categoryId = req?.query?.categoryId as string | undefined;

      const where: any = { isDeleted: false };
      if (searchQuery) {
        where.name = { contains: searchQuery };
      }
      if (subCategoryId) {
        where.subCategoryId = Number(subCategoryId);
      }
      if (categoryId) {
        where.categoryId = Number(categoryId);
      }

      const total = await prisma.subSubCategory.count({ where });
      const totalPages = Math.ceil(total / limit);

      const subsubCatData = await prisma.subSubCategory.findMany({
        where,
        skip,
        take: limit,
      });

      res.status(200).json({
        success: true,
        data: subsubCatData,
        pagination: {
          page,
          limit,
          total,
          totalPages,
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

export default new allCategoriesController();
