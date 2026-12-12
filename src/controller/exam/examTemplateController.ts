import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";

const templateInclude = { fields: true, sections: true } as const;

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

      const template = await prisma.examTemplate.create({
        data: {
          name,
          createdBy: req.user!.id,
          fields: { create: (fields ?? []).map((f: any) => ({ ...f })) },
          sections: { create: (sections ?? []).map((s: any) => ({ ...s })) },
        },
        include: templateInclude,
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
      const templates = await prisma.examTemplate.findMany({
        where: { isDeleted: false },
        include: templateInclude,
        orderBy: { createdAt: "desc" },
      });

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
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid template id" });
        return;
      }
      const template = await prisma.examTemplate.findFirst({
        where: { id, isDeleted: false },
        include: templateInclude,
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
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid template id" });
        return;
      }
      const { name, fields, sections } = req.body;
      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: "Template name is required",
        });
        return;
      }

      const existing = await prisma.examTemplate.findFirst({
        where: { id, isDeleted: false },
      });
      if (!existing) {
        res
          .status(404)
          .json({ success: false, message: "Template not found" });
        return;
      }

      const fieldsArr = fields ?? [];
      const sectionsArr = sections ?? [];

      const template = await prisma.$transaction(async (tx) => {
        await tx.examTemplateField.deleteMany({ where: { templateId: id } });
        await tx.examTemplateSection.deleteMany({ where: { templateId: id } });
        await tx.examTemplate.update({
          where: { id },
          data: {
            name,
            ...(fieldsArr.length
              ? { fields: { create: fieldsArr.map((f: any) => ({ ...f })) } }
              : {}),
            ...(sectionsArr.length
              ? {
                  sections: {
                    create: sectionsArr.map((s: any) => ({ ...s })),
                  },
                }
              : {}),
          },
        });
        return tx.examTemplate.findUnique({ where: { id }, include: templateInclude });
      });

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
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json({ success: false, message: "Invalid template id" });
        return;
      }
      const existing = await prisma.examTemplate.findUnique({ where: { id } });
      if (!existing) {
        res
          .status(404)
          .json({ success: false, message: "Template not found" });
        return;
      }

      await prisma.examTemplate.update({
        where: { id },
        data: { isDeleted: true },
      });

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
