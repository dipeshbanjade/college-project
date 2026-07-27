import express from "express";
const router = express.Router();
import isAuthenticated, { authorize } from "../../middleware/auth";
import superAdminController from "../../controller/superAdmin/superAdminController";
router.get(
  "/fetch-grade-subject/:catId",
  isAuthenticated,
  superAdminController.fetchGradeSubject,
);

router.post(
  "/assign-teacher-in-grade-subject",
  isAuthenticated,
  superAdminController.teacherAssignGradeAndSubject,
);

router.get(
  "/fetch-all-teacher-assign",
  isAuthenticated,
  superAdminController.fetchAllTeacherAssign,
);
export default router;
