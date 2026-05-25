import { Request, Response, NextFunction } from "express";
import Category from "../../model/categories";
import subCategories from "../../model/subCategories";
import subsubCategories from "../../model/subsubCategories";

class allCategoriesController {
  async getAllCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const searchQuery = req.query.search as string;
      const filter: any = {};
      if (searchQuery) {
        filter.name = { $regex: searchQuery, $options: "i" };
      }
      const totalCategories = await Category.countDocuments(filter);
      const totalPages = Math.ceil(totalCategories / limit);

      const categories = await Category.find(filter).skip(skip).limit(limit);
      res.status(200).json({
        success: true,
        data: categories,
        pagination: {
          page,
          limit,
          totalCategories,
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

  async saveSubSubCategory(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, categoryId, subCategoryId } = req.body;
      const createdBy = (req as any).user.id;
      if (!name || !description || !categoryId || !subCategoryId) {
        res.status(400).json({
          success: false,
          message:
            "Name, description, categoryId and subCategoryId are required",
        });
        return;
      }
      const existingSubSubCategory = await subsubCategories.findOne({ name });
      if (existingSubSubCategory) {
        res.status(400).json({
          success: false,
          message: "SubSubCategory with this name already exists",
        });
        return;
      }
      const saveSubSubCategory = new subsubCategories({
        name,
        description,
        createdBy,
        categoryId,
        subCategoryId,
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
}

export default new allCategoriesController();
