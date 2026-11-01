import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import subCategories from "../../model/subCategories";
import userCurrentAssign from "../../model/userCurrentAssign";
import User from "../../model/user";

class teacherSubjectController {
  async fetchGradeSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const catId = req.params.catId as string;
      const data = await subCategories.aggregate([
        {
          $match: {
            categoryId: new Types.ObjectId(catId),
            isActive: true,
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: "subsubcategories",
            let: { subCatId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$subCategoryId", "$$subCatId"] },
                  isActive: true,
                  isDeleted: false,
                },
              },
              { $project: { _id: 1, name: 1, isActive: 1 } },
            ],
            as: "subSubCategories",
          },
        },
        {
          $project: {
            name: 1,
            isActive: 1,
            categoryId: 1,
            subSubCategories: 1,
          },
        },
      ]);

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

      const duplicateSubjectIds = subjects
        .map((subject: any) => subject.subsubCatId?.toString())
        .filter(
          (
            subjectId: string | undefined,
            index: number,
            ids: (string | undefined)[],
          ) => subjectId && ids.indexOf(subjectId) !== index,
        );
      if (duplicateSubjectIds.length > 0) {
        res.status(409).json({
          success: false,
          message: "The same subject cannot be assigned twice for one grade",
        });
        return;
      }

      // Scoped to this exact grade (subCatId): the same subject in a
      // different grade has its own subsubCatId, so it never conflicts here.
      const existingAssignments = await userCurrentAssign.find({
        userId: { $ne: userId },
        currentActive: { $ne: false },
        "assignMenu.submenu.subCatId": subCatId,
      });

      let conflictingSubject:
        | { subsubCatId: any; subsubcatName: string }
        | undefined;
      let conflictingTeacherId: any;

      for (const assignment of existingAssignments) {
        const grade = assignment.assignMenu
          .flatMap((category) => category.submenu)
          .find((grade) => grade.subCatId.toString() === subCatId);
        if (!grade) continue;

        const match = grade.subjectMenu.find((subject) =>
          subjects.some(
            (item: any) =>
              item.subsubCatId?.toString() === subject.subsubCatId.toString(),
          ),
        );
        if (match) {
          conflictingSubject = match;
          conflictingTeacherId = assignment.userId;
          break;
        }
      }

      if (conflictingSubject) {
        const conflictingTeacher = await User.findById(
          conflictingTeacherId,
        ).select("fullname");
        const teacherName = conflictingTeacher?.fullname ?? "another teacher";
        res.status(409).json({
          success: false,
          message: `${subCatName} with ${conflictingSubject.subsubcatName} is already assigned to ${teacherName}`,
        });
        return;
      }

      const subjectMenu = subjects.map((item: any) => ({
        subsubCatId: item.subsubCatId,
        subsubcatName: item.subsubcatName,
        isActive: true,
      }));

      let assignDoc = await userCurrentAssign.findOne({
        userId,
        currentActive: { $ne: false },
      });
      if (!assignDoc) {
        assignDoc = new userCurrentAssign({
          userId,
          assignMenu: [
            {
              categoryId,
              categoryName,
              isActive: true,
              submenu: [{ subCatId, subCatName, isActive: true, subjectMenu }],
            },
          ],
        });
      } else {
        let categoryEntry = assignDoc.assignMenu.find(
          (menu) => menu.categoryId.toString() === categoryId,
        );

        if (!categoryEntry) {
          assignDoc.assignMenu.push({
            categoryId,
            categoryName,
            isActive: true,
            submenu: [{ subCatId, subCatName, isActive: true, subjectMenu }],
          } as any);
        } else {
          let gradeEntry = categoryEntry.submenu.find(
            (menu) => menu.subCatId.toString() === subCatId,
          );

          if (!gradeEntry) {
            categoryEntry.submenu.push({
              subCatId,
              subCatName,
              isActive: true,
              subjectMenu,
            } as any);
          } else {
            gradeEntry.subCatName = subCatName;
            gradeEntry.subjectMenu = subjectMenu as any;
            gradeEntry.isActive = true;
          }
        }
      }

      assignDoc.currentActive = true;
      await assignDoc.save();
      res.status(200).json({
        success: true,
        message: "Teacher assignment saved successfully",
        data: assignDoc,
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
      const data = await userCurrentAssign
        .find({ currentActive: true })
        .select("userId assignMenu");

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

      const assignDoc = await userCurrentAssign.findOne({ userId });
      if (!assignDoc) {
        res.status(404).json({
          success: false,
          message: "Teacher assignment was not found",
        });
        return;
      }

      const categoryEntry = assignDoc.assignMenu.find(
        (menu) => menu.categoryId.toString() === categoryId,
      );
      if (categoryEntry) {
        categoryEntry.submenu = categoryEntry.submenu.filter(
          (menu) => menu.subCatId.toString() !== subCatId,
        ) as typeof categoryEntry.submenu;
        assignDoc.assignMenu = assignDoc.assignMenu.filter(
          (menu) => menu.submenu.length > 0,
        ) as typeof assignDoc.assignMenu;
      }

      if (assignDoc.assignMenu.length === 0) {
        await userCurrentAssign.deleteOne({ _id: assignDoc._id });
      } else {
        await assignDoc.save();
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
