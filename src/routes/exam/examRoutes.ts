import express from "express";
const router = express.Router();
import isAuthenticated, { authorize } from "../../middleware/auth";
import examTemplateController from "../../controller/exam/examTemplateController";
import examPaperController from "../../controller/exam/examPaperController";

// Templates — superadmin and teacher can both create/edit; only
// superadmin can delete a shared template out from under everyone.
router.post(
  "/templates",
  isAuthenticated,
  authorize("sup", "teacher"),
  examTemplateController.createTemplate,
);
router.get(
  "/templates",
  isAuthenticated,
  authorize("sup", "teacher"),
  examTemplateController.fetchTemplates,
);
router.get(
  "/templates/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  examTemplateController.fetchTemplateById,
);
router.patch(
  "/templates/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  examTemplateController.updateTemplate,
);
router.delete(
  "/templates/:id",
  isAuthenticated,
  authorize("sup"),
  examTemplateController.deleteTemplate,
);

// Question bank — practice questions already written for a subject's
// chapters, offered as pick-list options while building a paper.
router.get(
  "/question-bank/:subSubCategoryId",
  isAuthenticated,
  authorize("sup", "teacher"),
  examPaperController.fetchQuestionBank,
);

// Papers — a teacher's filled-in instance of a template for one subject.
router.post(
  "/papers",
  isAuthenticated,
  authorize("sup", "teacher"),
  examPaperController.createPaper,
);
router.get(
  "/papers",
  isAuthenticated,
  authorize("sup", "teacher"),
  examPaperController.fetchPapers,
);
router.get(
  "/papers/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  examPaperController.fetchPaperById,
);
router.patch(
  "/papers/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  examPaperController.updatePaper,
);
router.delete(
  "/papers/:id",
  isAuthenticated,
  authorize("sup", "teacher"),
  examPaperController.deletePaper,
);

export default router;
