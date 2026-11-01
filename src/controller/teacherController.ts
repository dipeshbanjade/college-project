import { Request, Response, NextFunction } from "express";
import { Types, type QueryFilter } from "mongoose";
import userCurrentAssign from "../model/userCurrentAssign";
import User from "../model/user";
import type { IUser } from "../TInterface/interfaceList";

class TeacherController {
  async getTeacherMenu(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const teacherId = req.user?.id;
      const role = req.user?.userRole;

      if (!teacherId || role !== "teacher") {
        res.status(403).json({
          success: false,
          message: "Forbidden: teacher access only",
        });
        return;
      }

      const assignDoc = await userCurrentAssign
        .findOne({ userId: teacherId, currentActive: { $ne: false } })
        .select("assignMenu");

      res.status(200).json({
        success: true,
        assignMenu: assignDoc?.assignMenu || [],
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllAssignLearner(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user?.id;
      const role = req.user?.userRole;
      const selectedSubCatId = req.query.subCatId as string | undefined;

      if (!userId || !["teacher", "sup"].includes(role || "")) {
        res.status(403).json({
          success: false,
          message: "Forbidden: teacher or superadmin access only",
        });
        return;
      }

      if (selectedSubCatId && !Types.ObjectId.isValid(selectedSubCatId)) {
        res.status(400).json({
          success: false,
          message: "Invalid grade id",
        });
        return;
      }

      let gradeIds: any[] = [];
      let subjectIds: any[] = [];
      if (role === "teacher") {
        const assignment = await userCurrentAssign
          .findOne({ userId, currentActive: { $ne: false } })
          .select("assignMenu");

        const assignedGrades =
          assignment?.assignMenu.flatMap((category) => category.submenu) ?? [];
        const selectedGrade = selectedSubCatId
          ? assignedGrades.find(
              (grade) => grade.subCatId.toString() === selectedSubCatId,
            )
          : undefined;

        if (selectedSubCatId && !selectedGrade) {
          res.status(403).json({
            success: false,
            message: "This grade is not assigned to the teacher",
          });
          return;
        }

        const grades = selectedGrade ? [selectedGrade] : assignedGrades;
        gradeIds = grades.map((grade) => grade.subCatId);
        subjectIds = grades.flatMap((grade) =>
          grade.subjectMenu.map((subject) => subject.subsubCatId),
        );
      }

      const students =
        role === "sup" || (gradeIds.length > 0 && subjectIds.length > 0)
          ? await User.find({
              userRole: "user",
              isActive: true,
              isDeleted: false,
              ...(role === "sup" &&
                selectedSubCatId && {
                  subcatId: selectedSubCatId,
                }),
              ...(role === "teacher" && {
                subcatId: { $in: gradeIds },
                subsubCatId: { $in: subjectIds },
              }),
            } as QueryFilter<IUser>)
              .select(
                "_id fullname username phoneNo catId subcatId subsubCatId createdAt isApproved",
              )
              .populate("subcatId", "name")
              .populate("subsubCatId", "name")
              .sort({ fullname: 1 })
          : [];

      const learnerData = students.map((student: any) => {
        const learner = student.toObject();
        return { ...learner, grade: learner.subcatId };
      });

      res.status(200).json({
        success: true,
        data: learnerData,
        permissions: {
          canAdd: role === "sup",
          canEdit: role === "sup" || role === "teacher",
          canDelete: role === "sup",
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new TeacherController(); // single shared instance, no user in constructor
