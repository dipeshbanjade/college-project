import express from "express";
const router = express.Router();
import userController from "../../controller/userController";
import isAuthenticated from "../../middleware/auth";
import appController from "../../controller/setting/appController";
router.get("/", appController.getAppData);
router.post("/register", userController.registerUser);
router.post("/login", userController.loginuser);
router.get("/logout", isAuthenticated, userController.logoutUser);
router.get("/users", isAuthenticated, userController.userList);
router.post(
  "/change-password",
  isAuthenticated,
  userController.changeUserPassword,
);
export default router;
