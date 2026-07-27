import mongoose from "mongoose";
import User from "../../model/user";
import subsubCategories from "../../model/subsubCategories";

export interface IRegisterFields {
  fullname: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export const checkMyValidation = (fields: IRegisterFields): string[] => {
  const errors: string[] = [];

  const fullname = fields.fullname?.trim() ?? "";
  if (!fullname) {
    errors.push("fullname is required");
  } else if (fullname.length < 3 || fullname.length > 20) {
    errors.push("fullname must be between 3 and 20 characters");
  }

  if (!fields.username?.trim()) {
    errors.push("username is required");
  }

  if (!fields.password || fields.password.length < 6) {
    errors.push("password must be at least 6 characters");
  }

  if (fields.password !== fields.confirmPassword) {
    errors.push("password and confirmPassword do not match");
  }

  return errors;
};

export interface ICategoryIds {
  categoryId?: string;
  subCategoryId?: string;
  subSubCategoryId?: string;
}

const categoryIdLabels: Record<keyof ICategoryIds, string> = {
  categoryId: "categoryId",
  subCategoryId: "subCategoryId",
  subSubCategoryId: "subSubCategoryId",
};

export const checkCategoryValidation = (
  fields: ICategoryIds,
  requiredFields: (keyof ICategoryIds)[] = ["categoryId", "subCategoryId"],
): string[] => {
  const errors: string[] = [];

  (Object.keys(categoryIdLabels) as (keyof ICategoryIds)[]).forEach((key) => {
    const value = fields[key];
    const label = categoryIdLabels[key];

    if (!value) {
      if (requiredFields.includes(key)) {
        errors.push(`${label} is required`);
      }
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(value)) {
      errors.push(`${label} must be a valid id`);
    }
  });

  return errors;
};

export const checkEmailExists = async (username: string) => {
  return User.findOne({ username }).select("_id fullname username");
};

export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const findCatIdBySubSubSubCatId = (value: string) => {
  return subsubCategories.findById(value).select("categoryId subCategoryId");
};

export const getUserSubjectList = async (
  catId?: string,
  subcatId?: string,
) => {
  if (!catId || !subcatId) {
    return [];
  }

  return subsubCategories
    .find({ categoryId: catId, subCategoryId: subcatId, isActive: true })
    .select("_id name description")
    .sort({ name: "asc" });
};
