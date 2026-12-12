import { Request, Response, NextFunction } from "express";
import prisma from "../db/prismaClient";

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

      const assignment = await prisma.teacherAssignment.findFirst({
        where: { userId: teacherId, currentActive: true },
        include: {
          categories: {
            include: {
              grades: {
                include: {
                  subjects: {
                    include: {
                      subSubCategory: { select: { googleMeetEnabled: true } },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const assignMenu = (assignment?.categories ?? []).map((category) => ({
        ...category,
        grades: category.grades.map((grade) => ({
          ...grade,
          subjects: grade.subjects.map((subject) => ({
            ...subject,
            googleMeetEnabled: subject.subSubCategory?.googleMeetEnabled ?? false,
          })),
        })),
      }));

      res.status(200).json({
        success: true,
        assignMenu,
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
      const selectedSubCatIdRaw = req.query.subCatId as string | undefined;

      if (!userId || !["teacher", "sup"].includes(role || "")) {
        res.status(403).json({
          success: false,
          message: "Forbidden: teacher or superadmin access only",
        });
        return;
      }

      if (
        selectedSubCatIdRaw &&
        !Number.isInteger(Number(selectedSubCatIdRaw))
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid grade id",
        });
        return;
      }

      let gradeIds: number[] = [];
      let subjectIds: number[] = [];
      if (role === "teacher") {
        const assignment = await prisma.teacherAssignment.findFirst({
          where: { userId, currentActive: true },
          include: {
            categories: { include: { grades: { include: { subjects: true } } } },
          },
        });

        const assignedGrades =
          assignment?.categories.flatMap((category) => category.grades) ?? [];
        const selectedGrade = selectedSubCatIdRaw
          ? assignedGrades.find(
              (grade) => grade.subCatId === Number(selectedSubCatIdRaw),
            )
          : undefined;

        if (selectedSubCatIdRaw && !selectedGrade) {
          res.status(403).json({
            success: false,
            message: "This grade is not assigned to the teacher",
          });
          return;
        }

        const grades = selectedGrade ? [selectedGrade] : assignedGrades;
        gradeIds = grades.map((grade) => grade.subCatId);
        subjectIds = grades.flatMap((grade) =>
          grade.subjects.map((subject) => subject.subsubCatId),
        );
      }

      const students =
        role === "sup" || (gradeIds.length > 0 && subjectIds.length > 0)
          ? await prisma.user.findMany({
              where: {
                userRole: "user",
                isActive: true,
                isDeleted: false,
                ...(role === "sup" &&
                  selectedSubCatIdRaw && {
                    subcatId: Number(selectedSubCatIdRaw),
                  }),
                ...(role === "teacher" && {
                  subcatId: { in: gradeIds },
                  subSubCategories: {
                    some: { subSubCategoryId: { in: subjectIds } },
                  },
                }),
              },
              select: {
                id: true,
                fullname: true,
                username: true,
                phoneNo: true,
                catId: true,
                createdAt: true,
                isApproved: true,
                subCategory: { select: { id: true, name: true } },
                subSubCategories: {
                  include: { subSubCategory: { select: { id: true, name: true } } },
                },
              },
              orderBy: { fullname: "asc" },
            })
          : [];

      const learnerData = students.map((student: any) => {
        const subcatIdPopulated = student.subCategory
          ? { _id: student.subCategory.id, name: student.subCategory.name }
          : null;
        const subsubCatIdPopulated = student.subSubCategories.map(
          (x: any) => ({
            _id: x.subSubCategory.id,
            name: x.subSubCategory.name,
          }),
        );
        return {
          _id: student.id,
          fullname: student.fullname,
          username: student.username,
          phoneNo: student.phoneNo,
          catId: student.catId,
          subcatId: subcatIdPopulated,
          subsubCatId: subsubCatIdPopulated,
          createdAt: student.createdAt,
          isApproved: student.isApproved,
          grade: subcatIdPopulated,
        };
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
