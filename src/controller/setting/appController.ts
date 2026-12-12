import { Request, Response, NextFunction } from "express";
import prisma from "../../db/prismaClient";
class appController {
  async getAppData(req: Request, res: Response): Promise<void> {
    try {
      const sectorData = await prisma.category.findMany({
        where: { isActive: true, isDeleted: false },
        select: {
          id: true,
          name: true,
          subCategories: {
            where: { isActive: true, isDeleted: false },
            select: { id: true, name: true },
          },
        },
      });
      res.status(200).json({
        success: true,
        data: sectorData,
      });
    } catch (error) {
      console.log(error);
      res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Internal Server Error",
      });
    }
  }
}
export default new appController();
