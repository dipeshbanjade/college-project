import { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import Notice from "../model/notice";

class NoticeController {
  async listForLearner(req: Request, res: Response, next: NextFunction) {
    try {
      const now = new Date();
      const notices = await Notice.find({
        isActive: true,
        $and: [
          {
            $or: [
              { startDate: { $exists: false } },
              { startDate: { $lte: now } },
            ],
          },
          {
            $or: [{ endDate: { $exists: false } }, { endDate: { $gte: now } }],
          },
        ],
        $or: [{ tag: "all" }, { tag: "grade", gradeId: req.user?.subcatId }],
      })
        .populate("gradeId", "name")
        .sort({ createdAt: -1 });
      res.status(200).json({ success: true, data: notices });
    } catch (error) {
      next(error);
    }
  }

  async listForManager(req: Request, res: Response, next: NextFunction) {
    try {
      const filter =
        req.user?.userRole === "teacher"
          ? { createdBy: req.user.id, isActive: true }
          : { isActive: true };
      const notices = await Notice.find(filter)
        .populate("gradeId", "name")
        .sort({ createdAt: -1 });
      res.status(200).json({ success: true, data: notices });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        title,
        description,
        image,
        video,
        tag,
        gradeId,
        startDate,
        endDate,
      } = req.body;
      if (
        !title?.trim() ||
        !description?.trim() ||
        !["all", "grade"].includes(tag)
      ) {
        res.status(400).json({
          success: false,
          message: "Title, description and a valid tag are required",
        });
        return;
      }
      if (tag === "grade" && (!gradeId || !Types.ObjectId.isValid(gradeId))) {
        res.status(400).json({
          success: false,
          message: "A valid grade is required for a grade notice",
        });
        return;
      }
      if (tag === "all" && req.user?.userRole !== "sup") {
        res.status(403).json({
          success: false,
          message: "Only superadmin can post notices for all learners",
        });
        return;
      }
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        res
          .status(400)
          .json({
            success: false,
            message: "End date must be after start date",
          });
        return;
      }
      const authorRole = req.user?.userRole === "sup" ? "sup" : "teacher";
      const notice = await Notice.create({
        title: title.trim(),
        description: description.trim(),
        image,
        video,
        tag,
        gradeId: tag === "grade" ? gradeId : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        createdBy: req.user?.id,
        authorName: req.user?.fullname,
        authorRole,
      });
      res.status(201).json({ success: true, data: notice });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const filter =
        req.user?.userRole === "teacher"
          ? { _id: req.params.id, createdBy: req.user.id }
          : { _id: req.params.id };
      const {
        title,
        description,
        image,
        video,
        tag,
        gradeId,
        startDate,
        endDate,
      } = req.body;
      if (tag === "all" && req.user?.userRole !== "sup") {
        res.status(403).json({
          success: false,
          message: "Only superadmin can use the all learners tag",
        });
        return;
      }
      if (tag === "grade" && (!gradeId || !Types.ObjectId.isValid(gradeId))) {
        res.status(400).json({
          success: false,
          message: "A valid grade is required for a grade notice",
        });
        return;
      }
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        res
          .status(400)
          .json({
            success: false,
            message: "End date must be after start date",
          });
        return;
      }
      const notice = await Notice.findOneAndUpdate(
        filter,
        {
          title,
          description,
          image,
          video,
          tag,
          gradeId: tag === "grade" ? gradeId : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
        { new: true, runValidators: true },
      ).populate("gradeId", "name");
      if (!notice) {
        res.status(404).json({ success: false, message: "Notice not found" });
        return;
      }
      res.status(200).json({ success: true, data: notice });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const filter =
        req.user?.userRole === "teacher"
          ? { _id: req.params.id, createdBy: req.user.id }
          : { _id: req.params.id };
      const notice = await Notice.findOneAndUpdate(
        filter,
        { isActive: false },
        { new: true },
      );
      if (!notice) {
        res.status(404).json({ success: false, message: "Notice not found" });
        return;
      }
      res
        .status(200)
        .json({ success: true, message: "Notice deleted successfully" });
    } catch (error) {
      next(error);
    }
  }
}

export default new NoticeController();
