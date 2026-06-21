import { Request, Response, NextFunction } from "express";
import Category from "../../model/categories";
class appController {
  async getAppData(req: Request, res: Response): Promise<void> {
    try {
      const sectorData = await Category.find({
        isActive: true,
        isDeleted: false,
      }).select("_id name");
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
