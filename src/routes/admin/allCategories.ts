import express from "express";
const router = express.Router();
import allCategoriesController from "../../controller/setting/allCategoresController";
import isAuthenticated, { authorize } from "../../middleware/auth";

router.get(
  "/categories",
  isAuthenticated,
  allCategoriesController.getAllCategories,
);

router.post(
  "/save-category",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.saveCategory,
);

router.patch(
  "/categories/:id",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.editCategories,
);

router.delete(
  "/categories/:id",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.deleteCategory,
);

router.get(
  "/fetch-teacher-menu",
  isAuthenticated,
  allCategoriesController.fetchTeacherMenu,
);

router.get(
  "/subcategories",
  isAuthenticated,
  allCategoriesController.fetchAllSubCategories,
);

router.post(
  "/save-subcategory",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.saveSubCategory,
);

router.patch(
  "/subcategories/:id",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.editSubCategory,
);

router.delete(
  "/subcategories/:id",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.deleteSubCategory,
);

router.get(
  "/subsubcategories",
  isAuthenticated,
  allCategoriesController.fetchSubSubCategories,
);

router.post(
  "/save-subsubcategory",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.saveSubSubCategory,
);

router.patch(
  "/subsubcategories/:id",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.editSubSubCategory,
);

router.delete(
  "/subsubcategories/:id",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.deleteSubSubCategory,
);

router.get(
  "/subject-report",
  isAuthenticated,
  authorize("sup"),
  allCategoriesController.fetchSubjectReport,
);

export default router;
