import express from "express";
const router = express.Router();
import isAuthenticated, { authorize } from "../../middleware/auth";
import superAdminController from "../../controller/superAdmin/superAdminController";
import teacherSubjectController from "../../controller/superAdmin/teacherSubjectController";
import teacherController from "../../controller/teacherController";

router.get(
  "/learner-list",
  isAuthenticated,
  authorize("sup"),
  teacherController.getAllAssignLearner,
);

router.get(
  "/fetch-grade-subject/:catId",
  isAuthenticated,
  teacherSubjectController.fetchGradeSubject,
);

router.post(
  "/assign-teacher-in-grade-subject",
  isAuthenticated,
  teacherSubjectController.assignTeacherInSubject,
);

router.get(
  "/fetch-all-teacher-assign",
  isAuthenticated,
  teacherSubjectController.fetchAllSubject,
);

router.delete(
  "/remove-teacher-assignment",
  isAuthenticated,
  teacherSubjectController.removeTeacherAssignment,
);

router.post(
  "/save-subject-name",
  isAuthenticated,
  superAdminController.saveSubject,
);

router.patch(
  "/subjects/:id",
  isAuthenticated,
  superAdminController.editSubject,
);

router.get("/subject-list", isAuthenticated, superAdminController.fetchSubject);

export default router;
