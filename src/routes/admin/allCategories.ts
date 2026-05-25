import express from "express";
const router = express.Router();
import allCategoriesController from "../../controller/setting/allCategoresController";
import isAuthenticated from "../../middleware/auth";
router.get(
  "/categories",
  isAuthenticated,
  allCategoriesController.getAllCategories,
);
router.post(
  "/save-category",
  isAuthenticated,
  allCategoriesController.saveCategory,
);

router.post(
  "/save-subcategory",
  isAuthenticated,
  allCategoriesController.saveSubCategory,
);
router.post(
  "/save-subsubcategory",
  isAuthenticated,
  allCategoriesController.saveSubSubCategory,
);
export default router;
