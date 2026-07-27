import express from "express";
const router = express.Router();
import teacherController from "../../controller/teacherController";
import isAuthenticated, { authorize } from "../../middleware/auth";
import subjectTopicController from "../../controller/admin/teacher/subjectTopicController";
import chapterContentController from "../../controller/admin/teacher/chapterContentController";
router.get("/menu-list", isAuthenticated, teacherController.getTeacherMenu);

router.post(
  "/chapter-list",
  isAuthenticated,
  subjectTopicController.fetchAllChapter,
);

router.post(
  "/create-chapter-name",
  isAuthenticated,
  subjectTopicController.saveChapter,
);

router.patch(
  "/update-chapter/:id",
  isAuthenticated,
  subjectTopicController.updateChapter,
);

router.get(
  "/chapter/:chapterId",
  isAuthenticated,
  chapterContentController.getChapter,
);

router.get(
  "/chapter/:chapterId/content/:contentId",
  isAuthenticated,
  chapterContentController.getContent,
);

router.post(
  "/chapter/:chapterId/content",
  isAuthenticated,
  chapterContentController.addContent,
);

router.patch(
  "/chapter/:chapterId/content/:itemId",
  isAuthenticated,
  chapterContentController.updateContent,
);

router.post(
  "/chapter/:chapterId/video",
  isAuthenticated,
  chapterContentController.addVideo,
);

router.patch(
  "/chapter/:chapterId/video/:itemId",
  isAuthenticated,
  chapterContentController.updateVideo,
);

router.post(
  "/chapter/:chapterId/pdf",
  isAuthenticated,
  chapterContentController.addPdf,
);

router.patch(
  "/chapter/:chapterId/pdf/:itemId",
  isAuthenticated,
  chapterContentController.updatePdf,
);

router.post(
  "/chapter/:chapterId/assignment",
  isAuthenticated,
  chapterContentController.addAssignment,
);

router.patch(
  "/chapter/:chapterId/assignment/:itemId",
  isAuthenticated,
  chapterContentController.updateAssignment,
);

router.post(
  "/chapter/:chapterId/practice",
  isAuthenticated,
  chapterContentController.addPractice,
);

router.patch(
  "/chapter/:chapterId/practice/:itemId",
  isAuthenticated,
  chapterContentController.updatePractice,
);
export default router;
