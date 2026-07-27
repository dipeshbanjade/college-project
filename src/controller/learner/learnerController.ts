import chapter from "../../model/chapter";
import { NextFunction, Request, Response } from "express";

class learnerController {
  async learnerInitData(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subjectId = req.query?.subjectId as string | undefined;
      const userId = req.user?._id;
      const catId = req.user?.catId;
      const subcatId = req.user?.subcatId;

      if (!catId || !subcatId || !userId) {
        res.status(400).json({
          success: false,
          message:
            "Incomplete registration, sector or subcategory selection missing",
        });
        return;
      }

      const chapters = await chapter.find({
        categoryId: catId,
        subCategoryId: subcatId,
        isDeleted: false,
        ...(subjectId && { subSubCategoryId: subjectId }),
      });

      res.status(200).json({
        success: true,
        data: {
          chapters,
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
export default new learnerController();
