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
  catId: Types.ObjectId;
  subcatId: Types.ObjectId;
  resetPasswordToken?: string;
  resetPasswordExpire?: Date;
  getJwtToken(): string;
  comparePassword(enteredPassword: string): Promise<boolean>;
  subsubCatId?: Types.ObjectId[];
  isApproved: boolean;
  deviceId?: string;
  registrationIp?: string;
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
  subjectId: string;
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
  teachingLevelSubject: {
    subcategoryId: Types.ObjectId;
    subjectId: Types.ObjectId;
  }[];
}

export interface ISubject extends Document {
  subjectName?: string;
  isDelete?: boolean;
  isActive?: boolean;
  createdBy?: string;
}

// Exam feature interfaces (templates, papers, header fields) live in
// their own file — see src/TInterface/exam.ts — kept out of this shared
// file so the whole feature stays easy to find/troubleshoot in one place.
