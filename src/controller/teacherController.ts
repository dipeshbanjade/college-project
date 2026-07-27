import { Request, Response, NextFunction } from "express";
import userCurrentAssign from "../model/userCurrentAssign";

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
        .findOne({ userId: teacherId, currentActive: true })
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
      const user = req.user; // this is your logged-in user, just like Auth::user()
      const userId = req.user?.id;
      const role = req.user?.userRole;
      console.log();
    } catch (error) {
      next(error);
    }
  }
}

export default new TeacherController(); // single shared instance, no user in constructor
