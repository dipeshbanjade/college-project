import chapter from "../../model/chapter";
import { NextFunction, Request, Response } from "express";
import { getUserSubjectList } from "../helper/helper";

class learnerController {
  async learnerInitData(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const requestedSubjectId = req.query?.subjectId as string | undefined;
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

      // Every subject offered in the learner's grade, not just the ones
      // they picked during onboarding — that's what the "switch subject"
      // dropdown on the dashboard lets them browse.
      const subjectList = await getUserSubjectList(catId, subcatId);
      const selectedSubjectId =
        requestedSubjectId ?? subjectList[0]?._id?.toString();

      const chapters = await chapter.find({
        categoryId: catId,
        subCategoryId: subcatId,
        isDeleted: false,
        ...(selectedSubjectId && { subSubCategoryId: selectedSubjectId }),
      });

      res.status(200).json({
        success: true,
        data: {
          subjectList,
          selectedSubjectId,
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
