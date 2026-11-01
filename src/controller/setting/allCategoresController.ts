import { Request, Response, NextFunction } from "express";
import Category from "../../model/categories";
import subCategories from "../../model/subCategories";
import subsubCategories from "../../model/subsubCategories";
import userCurrentAssign from "../../model/userCurrentAssign";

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

      const filter: any = { isDeleted: { $ne: true } };
      if (searchQuery) {
        filter.name = { $regex: searchQuery, $options: "i" };
      }
      const total = await Category.countDocuments(filter);
      const totalPages = Math.ceil(total / limit);

      const categories = await Category.find(filter).skip(skip).limit(limit);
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
      const createdBy = (req as any).user.id;
      if (!name || !description) {
        res.status(400).json({
          success: false,
          message: "Name and description are required",
        });
        return;
      }
      const existingCategory = await Category.findOne({ name });
      if (existingCategory) {
        res.status(400).json({
          success: false,
          message: "Category with this name already exists",
        });
        return;
      }

      const saveCategory = new Category({
        name,
        description,
        createdBy,
      });
      await saveCategory.save();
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
      const { id } = req.params;
      const { name, description } = req.body;
      if (!name && !description) {
        res.status(400).json({
          success: false,
          message: "Name or description is required",
        });
        return;
      }
      if (name) {
        const existingCategory = await Category.findOne({
          name,
          _id: { $ne: id },
        });
        if (existingCategory) {
          res.status(400).json({
            success: false,
            message: "Category with this name already exists",
          });
          return;
        }
      }
      const updatedCategory = await Category.findByIdAndUpdate(
        id,
        { ...(name && { name }), ...(description && { description }) },
        { returnDocument: "after", runValidators: true },
      );
      if (!updatedCategory) {
        res.status(404).json({
          success: false,
          message: "Category not found",
        });
        return;
      }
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
      const { id } = req.params;
      const deletedCategory = await Category.findByIdAndUpdate(
        id,
        { isDeleted: true, isActive: false },
        { returnDocument: "after" },
      );
      if (!deletedCategory) {
        res.status(404).json({
          success: false,
          message: "Category not found",
        });
        return;
      }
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
      const filter: any = { isDeleted: { $ne: true } };
      if (searchQuery) {
        filter.name = { $regex: searchQuery, $options: "i" };
      }
      if (categoryId) {
        filter.categoryId = categoryId;
      }

      const total = await subCategories.countDocuments(filter);
      const totalPages = Math.ceil(total / limit);
      const subcat = await subCategories.find(filter).skip(skip).limit(limit);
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
      const createdBy = (req as any).user.id;
      if (!name || !description || !categoryId) {
        res.status(400).json({
          success: false,
          message: "Name, description and categoryId are required",
        });
        return;
      }
      const existingCategory = await subCategories.findOne({ name });
      if (existingCategory) {
        res.status(400).json({
          success: false,
          message: "SubCategory with this name already exists",
        });
        return;
      }
      const saveSubCategory = new subCategories({
        name,
        description,
        createdBy,
        categoryId,
      });
      await saveSubCategory.save();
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
      const { id } = req.params;
      const { name, description, categoryId } = req.body;
      if (!name && !description && !categoryId) {
        res.status(400).json({
          success: false,
          message: "Name, description or categoryId is required",
        });
        return;
      }
      if (name) {
        const existingSubCategory = await subCategories.findOne({
          name,
          _id: { $ne: id },
        });
        if (existingSubCategory) {
          res.status(400).json({
            success: false,
            message: "SubCategory with this name already exists",
          });
          return;
        }
      }
      const updatedSubCategory = await subCategories.findByIdAndUpdate(
        id,
        {
          ...(name && { name }),
          ...(description && { description }),
          ...(categoryId && { categoryId }),
        },
        { returnDocument: "after", runValidators: true },
      );
      if (!updatedSubCategory) {
        res.status(404).json({
          success: false,
          message: "SubCategory not found",
        });
        return;
      }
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
      const { id } = req.params;
      const deletedSubCategory = await subCategories.findByIdAndUpdate(
        id,
        { isDeleted: true, isActive: false },
        { returnDocument: "after" },
      );
      if (!deletedSubCategory) {
        res.status(404).json({
          success: false,
          message: "SubCategory not found",
        });
        return;
      }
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
      const { name, description, categoryId, subCategoryId, subjectId } =
        req.body;
      const createdBy = (req as any).user.id;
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
      const existingSubSubCategory = await subsubCategories.findOne({
        subCategoryId: subCategoryId,
        subjectId: subjectId,
      });
      if (existingSubSubCategory) {
        res.status(400).json({
          success: false,
          message: "Subject already exists",
        });
        return;
      }
      const saveSubSubCategory = new subsubCategories({
        name,
        description,
        createdBy,
        categoryId,
        subCategoryId,
        subjectId,
      });
      await saveSubSubCategory.save();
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
      const { id } = req.params;
      const { name, description, categoryId, subCategoryId, subjectId } =
        req.body;
      if (
        !name &&
        !description &&
        !categoryId &&
        !subCategoryId &&
        !subjectId
      ) {
        res.status(400).json({
          success: false,
          message: "Name, description, categoryId or subCategoryId is required",
        });
        return;
      }
      const current = await subsubCategories.findById(id);
      if (!current) {
        res.status(404).json({
          success: false,
          message: "SubSubCategory not found",
        });
        return;
      }

      if (name) {
        const existingSubSubCategory = await subsubCategories.findOne({
          _id: { $ne: id },
          name,
          subCategoryId: subCategoryId ?? current.subCategoryId,
          subjectId: subjectId ?? current.subjectId,
          isDeleted: false,
        });
        if (existingSubSubCategory) {
          res.status(400).json({
            success: false,
            message: "SubSubCategory with this name already exists",
          });
          return;
        }
      }
      const updatedSubSubCategory = await subsubCategories.findByIdAndUpdate(
        id,
        {
          ...(name && { name }),
          ...(description && { description }),
          ...(categoryId && { categoryId }),
          ...(subCategoryId && { subCategoryId }),
          ...(subjectId && { subjectId }),
        },
        { returnDocument: "after", runValidators: true },
      );
      if (!updatedSubSubCategory) {
        res.status(404).json({
          success: false,
          message: "SubSubCategory not found",
        });
        return;
      }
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
      const { id } = req.params;
      const deletedSubSubCategory = await subsubCategories.findByIdAndUpdate(
        id,
        { isDeleted: true, isActive: false },
        { returnDocument: "after" },
      );
      if (!deletedSubSubCategory) {
        res.status(404).json({
          success: false,
          message: "SubSubCategory not found",
        });
        return;
      }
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

      const assignDoc = await userCurrentAssign
        .findOne({ userId: teacherId, currentActive: { $ne: false } })
        .select("assignMenu");

      res.status(200).json({
        success: true,
        assignMenu: assignDoc?.assignMenu || [],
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

      const filter: any = { isDeleted: { $ne: true } };
      if (searchQuery) {
        filter.name = { $regex: searchQuery, $options: "i" };
      }
      if (subCategoryId) {
        filter.subCategoryId = subCategoryId;
      }
      if (categoryId) {
        filter.categoryId = categoryId;
      }

      const total = await subsubCategories.countDocuments(filter);
      const totalPages = Math.ceil(total / limit);

      const subsubCatData = await subsubCategories
        .find(filter)
        .skip(skip)
        .limit(limit);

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
