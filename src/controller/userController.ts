import { Request, Response, NextFunction } from "express";
import User from "../model/user";
import { Types } from "mongoose";
import SubCategory from "../model/subCategories";
import { IUser } from "../TInterface/interfaceList";
import sendJwtToken from "../utils/jwtToken";
import jwt from "jsonwebtoken";
import companyProfile from "../model/companyProfile";
import {
  checkCategoryValidation,
  checkEmailExists,
  checkMyValidation,
  escapeRegex,
} from "./helper/helper";
class UserController {
  async registerUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        fullname,
        username,
        password,
        userRole,
        loginStep,
        confirmPassword,
        catId,
        deviceId,
      } = req.body;

      const errors = checkMyValidation({
        fullname,
        username,
        password,
        confirmPassword,
      });
      if (errors.length) {
        res.status(400).json({
          success: false,
          message: errors.join(", "),
        });
        return;
      }

      // No profile saved yet defaults to allowed — see getPublicSettings.
      const profile = await companyProfile
        .findOne()
        .select("allowLearnerRegistration");
      if (profile?.allowLearnerRegistration === false) {
        res.status(403).json({
          success: false,
          message: "Learner registration is currently closed.",
        });
        return;
      }

      if (deviceId) {
        const deviceInUse = await User.findOne({ deviceId });
        if (deviceInUse) {
          res.status(400).json({
            success: false,
            message:
              "This device has already been used to register an account.",
          });
          return;
        }
      }

      const user = (await User.create({
        fullname,
        username,
        password,
        userRole,
        loginStep,
        catId,
        deviceId,
        registrationIp: req.ip,
        isApproved: false,
      })) as IUser;
      await sendJwtToken(user, 201, res);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async loginuser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        res.status(400).json({
          success: false,
          message: "Please enter email and password",
        });
        return;
      }
      const user = await User.findOne({
        username,
      }).select("+password");
      if (!user) {
        res.status(401).json({
          success: false,
          message: "Invalid Email or Password",
        });
        return;
      }
      const isPasswordMatched = await user.comparePassword(password);
      if (!isPasswordMatched) {
        res.status(401).json({
          success: false,
          message: "Invalid Email or Password",
        });

        return;
      }

      if (!user.isActive) {
        res.status(403).json({
          success: false,
          message:
            "Your account has been deactivated. Please contact the administrator.",
        });
        return;
      }

      // Self-registered learners get a 24h grace login window, then need
      // a superadmin to approve them before they can log in again. Gated
      // on deviceId (only ever set by the new registration flow) so
      // accounts that pre-date this feature — which never had deviceId
      // captured and would otherwise hydrate isApproved as false via the
      // schema default — aren't retroactively locked out.
      if (user.userRole === "user" && !user.isApproved && user.deviceId) {
        const hoursSinceRegistration =
          (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60);
        if (hoursSinceRegistration >= 24) {
          res.status(403).json({
            success: false,
            message:
              "Your free trial has ended. Your account is awaiting superadmin approval.",
          });
          return;
        }
      }

      await sendJwtToken(user, 200, res);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async logoutUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    res.cookie("token", null, {
      expires: new Date(Date.now()),
      httpOnly: true,
    });
    res.status(200).json({
      success: true,
      message: "User logged out successfully",
    });
  }

  async userList(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      res.status(200).json({
        success: true,
        message: "User List",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async changeUserPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const oldPassword = req.body.oldPassword;
      const newPassword = req.body.newPassword;
      const token =
        req.cookies?.token || req.headers.authorization?.split(" ")[1];
      if (!token) {
        res.status(401).json({
          success: false,
          message: "Unauthorized: No token provided",
        });
        return;
      }
      const tokenDecoded: any = jwt.verify(
        token,
        process.env.JWT_SECRET as string,
      );
      console.log("Decoded token:", tokenDecoded);
      const userId = tokenDecoded.id;
      const user = await User.findById(userId).select("+password");
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }
      const isPasswordMatched = await user.comparePassword(oldPassword);
      if (!isPasswordMatched) {
        res.status(401).json({
          success: false,
          message: "Old password is incorrect",
        });
        return;
      }
      user.password = newPassword;
      await user.save();
      res.status(200).json({
        success: true,
        message: "User password changed successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async forgetPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const email = req.body.email;
      const user = await User.findOne({ email });
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }
      res.status(200).json({
        success: true,
        message: "Forget Password",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await User.findById(req.user?.id);
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }
      res.status(200).json({ success: true, user });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async getSubCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const catId = req.user?.catId;
      if (!catId) {
        res.status(400).json({
          success: false,
          message: "No category assigned to this user",
        });
        return;
      }
      const subCategories = await SubCategory.find({ categoryId: catId });
      res.status(200).json({ success: true, subCategories });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async saveUserSubcategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { subCategoriesId } = req.body;
      const user = await User.findById(req.user?.id);
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      await User.updateOne(
        { _id: req.user?.id },
        { $set: { loginStep: 2, subcatId: subCategoriesId } },
      );
      res.status(200).json({ success: true, message: "Subcategories saved" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // Onboarding step 2 — the learner picks which subject(s) they take
  // within the grade they just chose via saveUserSubcategories.
  async saveUserSubjects(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { subSubCategoryIds } = req.body;
      if (!Array.isArray(subSubCategoryIds) || subSubCategoryIds.length === 0) {
        res.status(400).json({
          success: false,
          message: "Select at least one subject",
        });
        return;
      }

      const user = await User.findById(req.user?.id);
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      await User.updateOne(
        { _id: req.user?.id },
        { $set: { subsubCatId: subSubCategoryIds } },
      );
      res.status(200).json({ success: true, message: "Subjects saved" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  async fetchAllUserByRole(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const roleName = req.params.role || "user";
      if (req.user?.userRole === "teacher" && roleName !== "user") {
        res.status(403).json({
          success: false,
          message: "Teachers can view learners only",
        });
        return;
      }
      const searchQuery = (req.query.search as string) || "";
      const gradeId = req.query.subCatId as string | undefined;
      if (gradeId && !Types.ObjectId.isValid(gradeId)) {
        res.status(400).json({
          success: false,
          message: "Invalid grade id",
        });
        return;
      }
      const catId = req.query.catId as string | undefined;
      if (catId && !Types.ObjectId.isValid(catId)) {
        res.status(400).json({
          success: false,
          message: "Invalid category id",
        });
        return;
      }
      const havePagination = req.query.havePagination !== "false";
      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(
        Math.max(parseInt(req.query.limit as string) || 20, 1),
        100,
      );

      const matchStage: Record<string, any> = { userRole: roleName };
      if (gradeId) {
        matchStage.subcatId = new Types.ObjectId(gradeId);
      }
      if (catId) {
        matchStage.catId = new Types.ObjectId(catId);
      }
      if (searchQuery) {
        const searchRegex = new RegExp(escapeRegex(searchQuery), "i");
        matchStage.$or = [
          { fullname: searchRegex },
          { username: searchRegex },
          { phoneNo: searchRegex },
        ];
      }

      const pipeline: any[] = [
        { $match: matchStage },
        {
          $lookup: {
            from: "categories",
            localField: "catId",
            foreignField: "_id",
            as: "Category",
          },
        },
        {
          $lookup: {
            from: "subcategories",
            localField: "subcatId",
            foreignField: "_id",
            as: "SubCategory",
          },
        },
        {
          $lookup: {
            from: "subsubcategories",
            localField: "subsubCatId",
            foreignField: "_id",
            as: "SubSubCategory",
          },
        },
        // Sort while createdAt is still on the document — the $project
        // below drops every field it doesn't list, so sorting after it
        // would silently sort on a field that no longer exists.
        { $sort: { createdAt: -1 } },
        {
          $project: {
            fullname: 1,
            username: 1,
            profilePic: 1,
            phoneNo: 1,
            createdAt: 1,
            isApproved: 1,
            isActive: 1,
            grade: { $arrayElemAt: ["$SubCategory", 0] },
            "Category._id": 1,
            "Category.name": 1,
            "SubCategory._id": 1,
            "SubCategory.name": 1,
            "SubSubCategory._id": 1,
            "SubSubCategory.name": 1,
          },
        },
      ];

      if (!havePagination) {
        const userList = await User.aggregate(pipeline);
        res.status(200).json({
          success: true,
          data: userList,
          permissions: {
            canAdd: req.user?.userRole === "sup",
            canEdit: ["sup", "teacher"].includes(req.user?.userRole || ""),
            canDelete: req.user?.userRole === "sup",
          },
        });
        return;
      }

      pipeline.push({
        $facet: {
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          totalCount: [{ $count: "count" }],
        },
      });

      const [result] = await User.aggregate(pipeline);
      const total = result?.totalCount?.[0]?.count || 0;

      res.status(200).json({
        success: true,
        data: result?.data || [],
        permissions: {
          canAdd: req.user?.userRole === "sup",
          canEdit: ["sup", "teacher"].includes(req.user?.userRole || ""),
          canDelete: req.user?.userRole === "sup",
        },
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // create teacher
  async createUserFromAdmin(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const {
        fullname,
        username,
        password,
        confirmPassword,
        catId,
        subcatId,
        subsubCatId,
        userRole,
      } = req.body;

      const errors = [
        ...checkMyValidation({ fullname, username, password, confirmPassword }),
        ...checkCategoryValidation(
          { categoryId: catId },
          // ["categoryId", "subCategoryId"],
          ["categoryId"],
        ),
      ];
      if (errors.length) {
        res.status(400).json({
          success: false,
          message: errors.join(", "),
        });
        return;
      }

      const existingUser = await checkEmailExists(username);
      if (existingUser) {
        res.status(400).json({
          success: false,
          message: `User already registered: ${existingUser.username}`,
        });
        return;
      }

      const user = (await User.create({
        fullname,
        username,
        password,
        userRole,
        loginStep: 2,
        catId,
        subcatId,
        subsubCatId,
        // Admin created this account directly — no approval gate needed.
        isApproved: true,
      })) as IUser;

      res.status(201).json({
        success: true,
        message: `Teacher created successfully: ${user.username}`,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async editUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }
      if (req.user?.userRole === "teacher" && user.userRole !== "user") {
        res.status(403).json({
          success: false,
          message: "Teachers can edit learners only",
        });
        return;
      }
      res.status(200).json({
        success: true,
        user,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async updateUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }
      if (req.user?.userRole === "teacher" && user.userRole !== "user") {
        res.status(403).json({
          success: false,
          message: "Teachers can edit learners only",
        });
        return;
      }

      const allowedFields = [
        "fullname",
        "phoneNo",
        "profilePic",
        "catId",
        "subcatId",
        "subsubCatId",
      ] as const;
      const updateFields: Record<string, any> = {};
      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          updateFields[field] = req.body[field];
        }
      });

      if (!Object.keys(updateFields).length) {
        res.status(400).json({
          success: false,
          message: "No fields provided to update",
        });
        return;
      }

      await User.updateOne({ _id: userId }, { $set: updateFields });
      res.status(200).json({
        success: true,
        message: "User updated successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async approveUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      user.isApproved = true;
      await user.save();

      res.status(200).json({
        success: true,
        message: `${user.fullname} has been approved`,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async deleteUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      await User.updateOne(
        { _id: userId },
        { $set: { isDeleted: true, isActive: false } },
      );
      res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async changeLearnerPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const { newPassword, confirmPassword } = req.body;

      if (!newPassword || newPassword.length < 6) {
        res.status(400).json({
          success: false,
          message: "Password must be at least 6 characters",
        });
        return;
      }
      if (confirmPassword !== undefined && newPassword !== confirmPassword) {
        res.status(400).json({
          success: false,
          message: "Password and confirmPassword do not match",
        });
        return;
      }

      // Usable for both learners and teachers — a superadmin resets
      // either from their respective management page.
      const targetUser = await User.findOne({
        _id: userId,
        userRole: { $in: ["user", "teacher"] },
      });
      if (!targetUser) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      targetUser.password = newPassword;
      await targetUser.save();
      res.status(200).json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Toggles a learner's or teacher's login access. isActive defaults to
  // false so the existing "Deactivate" call sites (which send no body)
  // keep working unchanged; pass isActive: true to reactivate.
  async setUserActiveStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const isActive =
        typeof req.body?.isActive === "boolean" ? req.body.isActive : false;

      const targetUser = await User.findOneAndUpdate(
        { _id: userId, userRole: { $in: ["user", "teacher"] } },
        { $set: { isActive } },
        { new: true },
      );

      if (!targetUser) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: `${targetUser.fullname} ${isActive ? "activated" : "deactivated"} successfully`,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Superadmin impersonation — issues a real login token for the target
  // teacher/learner without their password, so support/debugging can see
  // exactly what that account sees. Never allowed against another sup.
  async loginAsUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const targetUser = await User.findOne({
        _id: userId,
        userRole: { $in: ["user", "teacher"] },
      });

      if (!targetUser) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      if (!targetUser.isActive) {
        res.status(403).json({
          success: false,
          message: "This account is deactivated.",
        });
        return;
      }

      await sendJwtToken(targetUser, 200, res);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

export default new UserController();
