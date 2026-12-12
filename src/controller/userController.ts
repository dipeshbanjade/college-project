import { Request, Response, NextFunction } from "express";
import prisma from "../db/prismaClient";
import sendJwtToken from "../utils/jwtToken";
import jwt from "jsonwebtoken";
import { hashPassword, comparePassword } from "../utils/authUtils";
import {
  checkCategoryValidation,
  checkEmailExists,
  checkMyValidation,
} from "./helper/helper";

const isUniqueConstraintError = (error: any): boolean => error?.code === "P2002";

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
      const profile = await prisma.companyProfile.findUnique({
        where: { id: 1 },
        select: {
          allowLearnerRegistration: true,
          restrictDeviceRegistration: true,
        },
      });
      if (profile?.allowLearnerRegistration === false) {
        res.status(403).json({
          success: false,
          message: "Learner registration is currently closed.",
        });
        return;
      }

      // Defaults to on (one account per device) when no profile row exists
      // yet — see getPublicSettings for the same fallback.
      const deviceCheckEnabled = profile?.restrictDeviceRegistration ?? true;
      if (deviceCheckEnabled && deviceId) {
        const deviceInUse = await prisma.user.findFirst({
          where: { deviceId },
        });
        if (deviceInUse) {
          res.status(400).json({
            success: false,
            message:
              "This device has already been used to register an account.",
          });
          return;
        }
      }

      const hashedPassword = await hashPassword(password);
      const user = await prisma.user.create({
        data: {
          fullname,
          username,
          password: hashedPassword,
          userRole,
          loginStep,
          catId: catId !== undefined ? Number(catId) : undefined,
          deviceId,
          registrationIp: req.ip,
          isApproved: false,
        },
      });
      await sendJwtToken(user, 201, res);
    } catch (error: any) {
      if (isUniqueConstraintError(error)) {
        res.status(400).json({
          success: false,
          message: "User already registered",
        });
        return;
      }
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
      const user = await prisma.user.findUnique({
        where: { username },
      });
      if (!user) {
        res.status(401).json({
          success: false,
          message: "Invalid Email or Password",
        });
        return;
      }
      const isPasswordMatched = await comparePassword(password, user.password);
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
      const userId = Number(tokenDecoded.id);
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }
      const isPasswordMatched = await comparePassword(
        oldPassword,
        user.password,
      );
      if (!isPasswordMatched) {
        res.status(401).json({
          success: false,
          message: "Old password is incorrect",
        });
        return;
      }
      const hashedPassword = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });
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
      const user = await prisma.user.findFirst({ where: { username: email } });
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
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        include: { profilePics: true, subSubCategories: true },
      });
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }
      const { password, resetPasswordToken, resetPasswordExpire, ...safeUser } =
        user;
      res.status(200).json({ success: true, user: safeUser });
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
      const subCategories = await prisma.subCategory.findMany({
        where: { categoryId: catId },
      });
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
      const userId = req.user!.id;
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      await prisma.user.update({
        where: { id: userId },
        data: { loginStep: 2, subcatId: Number(subCategoriesId) },
      });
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

      const userId = req.user!.id;
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      await prisma.$transaction([
        prisma.userSubSubCategory.deleteMany({ where: { userId } }),
        prisma.userSubSubCategory.createMany({
          data: subSubCategoryIds.map((id: any) => ({
            userId,
            subSubCategoryId: Number(id),
          })),
        }),
      ]);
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
      const gradeIdRaw = req.query.subCatId as string | undefined;
      if (gradeIdRaw && !Number.isInteger(Number(gradeIdRaw))) {
        res.status(400).json({
          success: false,
          message: "Invalid grade id",
        });
        return;
      }
      const catIdRaw = req.query.catId as string | undefined;
      if (catIdRaw && !Number.isInteger(Number(catIdRaw))) {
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

      const where: any = { userRole: roleName };
      if (gradeIdRaw) {
        where.subcatId = Number(gradeIdRaw);
      }
      if (catIdRaw) {
        where.catId = Number(catIdRaw);
      }
      if (searchQuery) {
        where.OR = [
          { fullname: { contains: searchQuery } },
          { username: { contains: searchQuery } },
          { phoneNo: { contains: searchQuery } },
        ];
      }

      const include = {
        profilePics: true,
        category: { select: { id: true, name: true } },
        subCategory: { select: { id: true, name: true } },
        subSubCategories: {
          include: { subSubCategory: { select: { id: true, name: true } } },
        },
      } as const;

      const toLegacyShape = (u: any) => ({
        _id: u.id,
        fullname: u.fullname,
        username: u.username,
        profilePic: u.profilePics.map((p: any) => ({
          public_id: p.publicId,
          url: p.url,
        })),
        phoneNo: u.phoneNo,
        createdAt: u.createdAt,
        isApproved: u.isApproved,
        isActive: u.isActive,
        grade: u.subCategory
          ? { _id: u.subCategory.id, name: u.subCategory.name }
          : null,
        Category: u.category
          ? [{ _id: u.category.id, name: u.category.name }]
          : [],
        SubCategory: u.subCategory
          ? [{ _id: u.subCategory.id, name: u.subCategory.name }]
          : [],
        SubSubCategory: u.subSubCategories.map((x: any) => ({
          _id: x.subSubCategory.id,
          name: x.subSubCategory.name,
        })),
      });

      if (!havePagination) {
        const userList = await prisma.user.findMany({
          where,
          include,
          orderBy: { createdAt: "desc" },
        });
        res.status(200).json({
          success: true,
          data: userList.map(toLegacyShape),
          permissions: {
            canAdd: req.user?.userRole === "sup",
            canEdit: ["sup", "teacher"].includes(req.user?.userRole || ""),
            canDelete: req.user?.userRole === "sup",
          },
        });
        return;
      }

      const [userList, total] = await prisma.$transaction([
        prisma.user.findMany({
          where,
          include,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.user.count({ where }),
      ]);

      res.status(200).json({
        success: true,
        data: userList.map(toLegacyShape),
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

      const hashedPassword = await hashPassword(password);
      const user = await prisma.user.create({
        data: {
          fullname,
          username,
          password: hashedPassword,
          userRole,
          loginStep: 2,
          catId: catId !== undefined ? Number(catId) : undefined,
          subcatId: subcatId !== undefined ? Number(subcatId) : undefined,
          // Admin created this account directly — no approval gate needed.
          isApproved: true,
          ...(Array.isArray(subsubCatId) && subsubCatId.length
            ? {
                subSubCategories: {
                  create: subsubCatId.map((id: any) => ({
                    subSubCategoryId: Number(id),
                  })),
                },
              }
            : {}),
        },
      });

      res.status(201).json({
        success: true,
        message: `Teacher created successfully: ${user.username}`,
      });
    } catch (error: any) {
      if (isUniqueConstraintError(error)) {
        res.status(400).json({
          success: false,
          message: "User already registered",
        });
        return;
      }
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
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
      const user = await prisma.user.findUnique({ where: { id: userId } });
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
      const { password, resetPasswordToken, resetPasswordExpire, ...safeUser } =
        user;
      res.status(200).json({
        success: true,
        user: safeUser,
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
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
      const user = await prisma.user.findUnique({ where: { id: userId } });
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

      const allowedScalarFields = ["fullname", "phoneNo", "catId", "subcatId"] as const;
      const updateFields: Record<string, any> = {};
      allowedScalarFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          updateFields[field] =
            field === "catId" || field === "subcatId"
              ? Number(req.body[field])
              : req.body[field];
        }
      });

      const hasProfilePic = req.body.profilePic !== undefined;
      const hasSubsubCatId = req.body.subsubCatId !== undefined;

      if (
        !Object.keys(updateFields).length &&
        !hasProfilePic &&
        !hasSubsubCatId
      ) {
        res.status(400).json({
          success: false,
          message: "No fields provided to update",
        });
        return;
      }

      await prisma.$transaction(async (tx) => {
        if (Object.keys(updateFields).length) {
          await tx.user.update({ where: { id: userId }, data: updateFields });
        }
        if (hasProfilePic) {
          await tx.userProfilePic.deleteMany({ where: { userId } });
          const pics = Array.isArray(req.body.profilePic)
            ? req.body.profilePic
            : [];
          if (pics.length) {
            await tx.userProfilePic.createMany({
              data: pics.map((p: any) => ({
                userId,
                publicId: p.public_id,
                url: p.url,
              })),
            });
          }
        }
        if (hasSubsubCatId) {
          await tx.userSubSubCategory.deleteMany({ where: { userId } });
          const ids = Array.isArray(req.body.subsubCatId)
            ? req.body.subsubCatId
            : [];
          if (ids.length) {
            await tx.userSubSubCategory.createMany({
              data: ids.map((id: any) => ({
                userId,
                subSubCategoryId: Number(id),
              })),
            });
          }
        }
      });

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
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
      const isApproved =
        typeof req.body?.isApproved === "boolean" ? req.body.isApproved : true;

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      await prisma.user.update({
        where: { id: userId },
        data: { isApproved },
      });

      res.status(200).json({
        success: true,
        message: `${user.fullname} has been ${isApproved ? "approved" : "unapproved"}`,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async bulkApproveUsers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userIds = Array.isArray(req.body?.userIds)
        ? req.body.userIds.map(Number)
        : [];
      if (!userIds.length || userIds.some((id: number) => !Number.isInteger(id))) {
        res.status(400).json({
          success: false,
          message: "Please provide a list of valid user ids",
        });
        return;
      }
      const isApproved =
        typeof req.body?.isApproved === "boolean" ? req.body.isApproved : true;

      const { count } = await prisma.user.updateMany({
        where: { id: { in: userIds } },
        data: { isApproved },
      });

      res.status(200).json({
        success: true,
        message: `${count} learner${count === 1 ? "" : "s"} ${isApproved ? "approved" : "unapproved"}`,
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
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      await prisma.user.update({
        where: { id: userId },
        data: { isDeleted: true, isActive: false },
      });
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
      const userId = Number(req.params.userId);
      const { newPassword, confirmPassword } = req.body;

      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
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
      const targetUser = await prisma.user.findFirst({
        where: { id: userId, userRole: { in: ["user", "teacher"] } },
      });
      if (!targetUser) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      const hashedPassword = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });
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
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
      const isActive =
        typeof req.body?.isActive === "boolean" ? req.body.isActive : false;

      const targetUser = await prisma.user.findFirst({
        where: { id: userId, userRole: { in: ["user", "teacher"] } },
      });
      if (!targetUser) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: { isActive },
      });

      res.status(200).json({
        success: true,
        message: `${updated.fullname} ${isActive ? "activated" : "deactivated"} successfully`,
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
      const userId = Number(req.params.userId);
      if (!Number.isInteger(userId)) {
        res.status(400).json({ success: false, message: "Invalid user id" });
        return;
      }
      const targetUser = await prisma.user.findFirst({
        where: { id: userId, userRole: { in: ["user", "teacher"] } },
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
