import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import teacherSubject from "../../model/teacherSubject";
import subCategories from "../../model/subCategories";
import subsubCategories from "../../model/subsubCategories";
import userCurrentAssign from "../../model/userCurrentAssign";
import subject from "../../model/subject";
class superAdminController {
  async fetchTeacherSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {}

  async fetchAllLearner(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {}

  async fetchAllTeacherSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {}

  async saveTeacherSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {}

  async editTeacherSubect(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {}

  async deleteTeacherSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {}

  async enrollLearnerByAdmin(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req?.query?.page as string) || 1;
      const limit = parseInt(req?.query?.limit as string) || 20;
      const skip = (page - 1) * limit;
      const searchQuery = req?.query?.search as string;

      const searchMatch: any = {};
      if (searchQuery) {
        searchMatch.$or = [
          { "userInfo.fullname": { $regex: searchQuery, $options: "i" } },
          { "userInfo.username": { $regex: searchQuery, $options: "i" } },
        ];
      }

      const pipeline: any[] = [
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "userInfo",
          },
        },
        {
          $unwind: {
            path: "$userInfo",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "categoryInfo",
          },
        },
        {
          $unwind: {
            path: "$categoryInfo",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "subcategories",
            localField: "subCategoryId",
            foreignField: "_id",
            as: "subCategoryInfo",
          },
        },
        {
          $unwind: {
            path: "$subCategoryInfo",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: "subsubcategories",
            localField: "subSubCategoryId",
            foreignField: "_id",
            as: "subSubCategoryInfo",
          },
        },
        {
          $unwind: {
            path: "$subSubCategoryInfo",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $match: {
            "userInfo.userRole": "teacher",
            ...searchMatch,
          },
        },
        { $sort: { createdAt: 1 } },
        {
          $project: {
            "userInfo.fullname": 1,
            "userInfo.username": 1,
            "userInfo.phoneNo": 1,
            "userInfo.catId": 1,
            "userInfo.subcatId": 1,
            "categoryInfo.name": 1,
            "categoryInfo.description": 1,
            "subCategoryInfo.name": 1,
            "subSubCategoryInfo.name": 1,
          },
        },
      ];

      const totalResult = await teacherSubject.aggregate([
        ...pipeline,
        { $count: "total" },
      ]);
      const totalData = totalResult[0]?.total || 0;
      const totalPages = Math.ceil(totalData / limit);

      const data = await teacherSubject.aggregate([
        ...pipeline,
        { $skip: skip },
        { $limit: limit },
      ]);

      res.status(200).json({
        success: true,
        data,
        pagination: {
          page,
          limit,
          totalData,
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

  async fetchGradeSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const catId = req?.params?.catId as string; // example academic other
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
      console.log(data);
      res.status(200).json({
        success: true,
        data: data,
      });
    } catch (error) {}
  }

  async teacherAssignGradeAndSubject(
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

      const subjectMenu = subjects.map((subject: any) => ({
        subsubCatId: subject.subsubCatId,
        subsubcatName: subject.subsubcatName,
      }));

      let assignDoc = await userCurrentAssign.findOne({ userId });

      if (!assignDoc) {
        assignDoc = new userCurrentAssign({
          userId,
          assignMenu: [
            {
              categoryId,
              categoryName,
              submenu: [{ subCatId, subCatName, subjectMenu }],
            },
          ],
        });
      } else {
        const categoryEntry = assignDoc.assignMenu.find(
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
          const gradeEntry = categoryEntry.submenu.find(
            (sm) => sm.subCatId.toString() === subCatId,
          );

          if (!gradeEntry) {
            categoryEntry.submenu.push({
              subCatId,
              subCatName,
              isActive: true,
              subjectMenu,
            } as any);
          } else {
            gradeEntry.subjectMenu = subjectMenu as any;
            gradeEntry.subCatName = subCatName;
          }
        }
      }

      await assignDoc.save();

      res.status(200).json({
        success: true,
        message: "Teacher assigned successfully",
        data: assignDoc,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async fetchAllTeacherAssign(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const data = await userCurrentAssign
        .find({ currentActive: true })
        .select("userId assignMenu");

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async saveSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subjectName = (req.body?.subjectName as string)?.trim();
      console.log(req.body, "subjectLength");
      if (!subjectName || subjectName.length < 3) {
        res.status(400).json({
          success: false,
          message: "subject name required at least more than 3 character",
        });
        return;
      }

      const isExists = await subject.findOne({
        subjectName: { $regex: `^${subjectName}$`, $options: "i" },
        isDelete: false,
      });

      if (isExists) {
        res.status(409).json({
          success: false,
          message: "subject name found duplicated",
        });
        return;
      }

      const saveData = await subject.create({
        subjectName,
        isDelete: false,
        isActive: true,
        createdBy: req?.user?._id,
      });

      res.status(201).json({
        success: true,
        message: `Subject created: ${subjectName}`,
        data: saveData,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async editSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const subjectId = req.params.id as string;
      const subjectName = (req.body?.subjectName as string)?.trim();

      if (!subjectName || subjectName.length < 3) {
        res.status(400).json({
          success: false,
          message: "Subject name must be at least 3 characters",
        });
        return;
      }

      const duplicate = await subject.findOne({
        _id: { $ne: subjectId },
        subjectName: { $regex: `^${subjectName}$`, $options: "i" },
        isDelete: false,
      });
      if (duplicate) {
        res.status(409).json({
          success: false,
          message: "Subject name found duplicated",
        });
        return;
      }

      const updatedSubject = await subject.findOneAndUpdate(
        { _id: subjectId, isDelete: false },
        { subjectName },
        { new: true, runValidators: true },
      );

      if (!updatedSubject) {
        res.status(404).json({
          success: false,
          message: "Subject not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: `Subject updated: ${subjectName}`,
        data: updatedSubject,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async fetchSubject(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const page = parseInt(req?.query?.page as string) || 1;
      const limit = parseInt(req?.query?.limit as string) || 20;
      const skip = (page - 1) * limit;
      const searchQuery = req?.query?.search as string;
      const withPagination = req?.query?.withPagination as string;

      // lightweight list (e.g. for dropdowns) — no pagination applied
      if (withPagination === "true") {
        const subjects = await subject
          .find({ isActive: true, isDelete: false }, { _id: 1, subjectName: 1 })
          .sort({ subjectName: 1 });
        res.status(200).json({
          success: true,
          data: subjects,
        });
        return;
      }

      const searchMatch: any = { isDelete: false };
      if (searchQuery) {
        searchMatch.subjectName = { $regex: searchQuery, $options: "i" };
      }

      const [data, total] = await Promise.all([
        subject
          .find(searchMatch)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        subject.countDocuments(searchMatch),
      ]);

      res.status(200).json({
        success: true,
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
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

export default new superAdminController();
