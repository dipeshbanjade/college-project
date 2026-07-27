import { Document, Types } from "mongoose";

export interface IUser extends Document {
  fullname: string;
  username: string;
  password: string;
  userRole: "sup" | "user" | "teacher";
  loginStep: Number;
  profilePic: {
    public_id: string;
    url: string;
  }[];
  phoneNo: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  catId: String;
  subcatId: String;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  getJwtToken(): string;
  comparePassword(enteredPassword: string): Promise<boolean>;
  subsubCatId?: string;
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
  orderColumn: number;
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
  isActive: boolean;
  isDeleted: boolean;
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
  isActive: boolean;
  isDeleted: boolean;
}

export interface IUserCurrentAssign extends Document {
  userId: Types.ObjectId;
  assignMenu: {
    categoryId: Types.ObjectId;
    categoryName: string;
    isActive: boolean;
    submenu: {
      subCatId: Types.ObjectId;
      subCatName: string;
      isActive: boolean;
      subjectMenu: {
        subsubCatId: Types.ObjectId;
        subsubcatName: string;
        isActive: boolean;
      }[];
    }[];
  }[];
  currentActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IChapter extends Document {
  categoryId: Types.ObjectId;
  subCategoryId: Types.ObjectId;
  subSubCategoryId?: Types.ObjectId;
  createdBy: Types.ObjectId;
  chapterTitle: string;
  chapterDesc: string;
  chapterThumbnail: string;
  orderColumn: number;
  chapterContent?: {
    _id?: Types.ObjectId;
    title: string;
    content?: string;
  }[];
  chapterPdf?: {
    title?: string;
    file?: {
      public_id?: string;
      url?: string;
    };
  }[];
  chapterVideo?: {
    title?: string;
    videoLink?: {
      public_id?: string;
      url?: string;
    };
    order?: number;
  }[];
  chapterAssignment?: {
    title?: string;
    hint?: string;
    deadline?: Date;
  }[];
  chapterPractice?: {
    question: string;
    option: string[];
    answer: string;
  }[];
  isActive: boolean;
  isDeleted: boolean;
  isEnable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITeacherSubject extends Document {
  categoryId: Types.ObjectId;
  subCategoryId: Types.ObjectId;
  subSubCategoryId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  userId: Types.ObjectId;
  isActive: boolean;
}
