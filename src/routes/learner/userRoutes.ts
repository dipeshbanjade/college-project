import express from "express";
const router = express.Router();
import userController from "../../controller/userController";
import isAuthenticated from "../../middleware/auth";
import appController from "../../controller/setting/appController";
import learnerController from "../../controller/learner/learnerController";
import assignmentSubmissionController from "../../controller/learner/assignmentSubmissionController";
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
router.get(
  "/fetch-user-by-role/:role",
  isAuthenticated,
  userController.fetchAllUserByRole,
);
router.post(
  "/create-user-from-admin",
  isAuthenticated,
  userController.createUserFromAdmin,
);
router.get("/edit-user/:userId", isAuthenticated, userController.editUser);
router.patch(
  "/update-user/:userId",
  isAuthenticated,
  userController.updateUser,
);
router.delete(
  "/delete-user/:userId",
  isAuthenticated,
  userController.deleteUser,
);

router.get(
  "/learner/init-data",
  isAuthenticated,
  learnerController.learnerInitData,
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
