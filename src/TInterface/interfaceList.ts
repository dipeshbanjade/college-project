import { Document } from "mongoose";

export interface IUser extends Document {
  fullname: string;
  username: string;
  password: string;
  userRole: String;
  loginStep: Number;
  profilePic: {
    public_id: string;
    url: string;
  }[];
  phoneNo: string;
  userlevel: "sup" | "user" | "teacher" | "admin";
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  getJwtToken(): string;
  comparePassword(enteredPassword: string): Promise<boolean>;
}

export interface ICategory extends Document {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  thumbnail: {
    public_id: string;
    url: string;
  };
  isActive: boolean;
  isDeleted: boolean;
}

export interface ISubCategory extends Document {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  categoryId: string;
  thumbnail: {
    public_id: string;
    url: string;
  };
}

export interface ISubSubCategory extends Document {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  categoryId: string;
  subCategoryId: string;
  subSubCategoryId: string;
  thumbnail: {
    public_id: string;
    url: string;
  };
}

export interface IUserCurrentAssign extends Document {
  userId: string;
  categoryId: string;
  subCategoryId: string;
  currentActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
