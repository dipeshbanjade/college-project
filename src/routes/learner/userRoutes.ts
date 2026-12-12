import express from "express";
const router = express.Router();
import userController from "../../controller/userController";
import isAuthenticated, { authorize } from "../../middleware/auth";
import appController from "../../controller/setting/appController";
import learnerController from "../../controller/learner/learnerController";
import assignmentSubmissionController from "../../controller/learner/assignmentSubmissionController";
import chapterContentController from "../../controller/admin/teacher/chapterContentController";
router.get("/", appController.getAppData);
router.post("/register", userController.registerUser);
router.post("/login", userController.loginuser);
router.post("/logout", isAuthenticated, userController.logoutUser);
router.get("/users", isAuthenticated, userController.userList);
router.post(
  "/change-password",
  isAuthenticated,
  userController.changeUserPassword,
);

router.get("/subcategores", isAuthenticated, userController.getSubCategories);
router.post(
  "/user-subcategores",
  isAuthenticated,
  userController.saveUserSubcategories,
);
router.post(
  "/user-subjects",
  isAuthenticated,
  userController.saveUserSubjects,
);
router.get(
  "/fetch-user-by-role/:role",
  isAuthenticated,
  authorize("sup", "teacher"),
  userController.fetchAllUserByRole,
);
router.post(
  "/create-user-from-admin",
  isAuthenticated,
  authorize("sup"),
  userController.createUserFromAdmin,
);
router.get(
  "/edit-user/:userId",
  isAuthenticated,
  authorize("sup", "teacher"),
  userController.editUser,
);
router.patch(
  "/update-user/:userId",
  isAuthenticated,
  authorize("sup", "teacher"),
  userController.updateUser,
);
router.delete(
  "/delete-user/:userId",
  isAuthenticated,
  authorize("sup"),
  userController.deleteUser,
);
router.patch(
  "/change-user-password/:userId",
  isAuthenticated,
  authorize("sup"),
  userController.changeLearnerPassword,
);
router.patch(
  "/deactivate-user/:userId",
  isAuthenticated,
  authorize("sup"),
  userController.setUserActiveStatus,
);
router.patch(
  "/approve-user/:userId",
  isAuthenticated,
  authorize("sup"),
  userController.approveUser,
);
router.patch(
  "/approve-users",
  isAuthenticated,
  authorize("sup"),
  userController.bulkApproveUsers,
);
router.post(
  "/login-as/:userId",
  isAuthenticated,
  authorize("sup"),
  userController.loginAsUser,
);

router.get(
  "/learner/init-data",
  isAuthenticated,
  learnerController.learnerInitData,
);
router.get(
  "/learner/live-classes",
  isAuthenticated,
  learnerController.getUpcomingLiveClasses,
);
router.get(
  "/learner/chapter/:chapterId/pdf/:itemId/view",
  isAuthenticated,
  chapterContentController.viewPdf,
);
router.post(
  "/learner/assignment-submit",
  isAuthenticated,
  assignmentSubmissionController.submitAssignment,
);
router.get(
  "/learner/assignment-submission/:assignmentId",
  isAuthenticated,
  assignmentSubmissionController.getSubmission,
);
export default router;
