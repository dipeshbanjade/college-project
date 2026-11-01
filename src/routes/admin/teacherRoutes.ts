import express from "express";
const router = express.Router();
import teacherController from "../../controller/teacherController";
import isAuthenticated, { authorize } from "../../middleware/auth";
import subjectTopicController from "../../controller/admin/teacher/subjectTopicController";
import chapterContentController from "../../controller/admin/teacher/chapterContentController";
import ocrReaderController from "../../controller/ocrReaderController";
import multer from "multer";

const ocrUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    callback(
      null,
      file.mimetype.startsWith("image/") || allowed.includes(file.mimetype),
    );
  },
});

const bookUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    callback(
      null,
      file.mimetype === "application/pdf" || file.mimetype.startsWith("image/"),
    );
  },
});

router.post(
  "/ocr/read",
  isAuthenticated,
  authorize("teacher"),
  ocrUpload.single("file"),
  ocrReaderController.read,
);
router.get("/menu-list", isAuthenticated, teacherController.getTeacherMenu);
router.get(
  "/learner-list",
  isAuthenticated,
  authorize("teacher", "sup"),
  teacherController.getAllAssignLearner,
);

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
router.post(
  "/chapter/:chapterId/pdf/upload",
  isAuthenticated,
  authorize("teacher"),
  bookUpload.single("file"),
  chapterContentController.uploadPdf,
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
