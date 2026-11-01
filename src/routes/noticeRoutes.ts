import express from "express";
import isAuthenticated, { authorize } from "../middleware/auth";
import noticeController from "../controller/noticeController";

const router = express.Router();
router.get(
  "/",
  isAuthenticated,
  authorize("user"),
  noticeController.listForLearner,
);
router.get(
  "/manage",
  isAuthenticated,
  authorize("sup", "teacher"),
  noticeController.listForManager,
);
router.post(
  "/",
  isAuthenticated,
  authorize("sup", "teacher"),
  noticeController.create,
);
router.patch(
  "/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  noticeController.update,
);
router.delete(
  "/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  noticeController.remove,
);
export default router;
