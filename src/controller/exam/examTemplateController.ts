import { Request, Response, NextFunction } from "express";
import examTemplate from "../../model/exam/examTemplate";

class examTemplateController {
  async createTemplate(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { name, fields, sections } = req.body;
      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: "Template name is required",
        });
        return;
      }

      const template = await examTemplate.create({
        name,
        fields: fields ?? [],
        sections: sections ?? [],
        createdBy: req.user?.id,
      });

      res.status(201).json({ success: true, data: template });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async fetchTemplates(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const templates = await examTemplate
        .find({ isDeleted: false })
        .sort({ createdAt: -1 });

      res.status(200).json({ success: true, data: templates });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async fetchTemplateById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const template = await examTemplate.findOne({
        _id: id,
        isDeleted: false,
      });
      if (!template) {
        res
          .status(404)
          .json({ success: false, message: "Template not found" });
        return;
      }

      res.status(200).json({ success: true, data: template });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async updateTemplate(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { name, fields, sections } = req.body;
      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: "Template name is required",
        });
        return;
      }

      const template = await examTemplate.findOneAndUpdate(
        { _id: id, isDeleted: false },
        { name, fields: fields ?? [], sections: sections ?? [] },
        { new: true, runValidators: true },
      );
      if (!template) {
        res
          .status(404)
          .json({ success: false, message: "Template not found" });
        return;
      }

      res.status(200).json({ success: true, data: template });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async deleteTemplate(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      const template = await examTemplate.findByIdAndUpdate(id, {
        isDeleted: true,
      });
      if (!template) {
        res
          .status(404)
          .json({ success: false, message: "Template not found" });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Template deleted successfully",
      });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

export default new examTemplateController();
