import { Request, Response, NextFunction } from "express";
import User from "../model/user";
import SubCategory from "../model/subCategories";
import { IUser } from "../TInterface/interfaceList";
import sendJwtToken from "../utils/jwtToken";
import jwt from "jsonwebtoken";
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

      const user = (await User.create({
        fullname,
        username,
        password,
        userRole,
        loginStep,
        catId,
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

  async fetchAllUserByRole(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const roleName = req.params.role || "user";
      const searchQuery = (req.query.search as string) || "";
      const havePagination = req.query.havePagination !== "false";
      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(
        Math.max(parseInt(req.query.limit as string) || 20, 1),
        100,
      );

      const matchStage: Record<string, any> = { userRole: roleName };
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
        {
          $project: {
            fullname: 1,
            username: 1,
            profilePic: 1,
            phoneNo: 1,
            "Category._id": 1,
            "Category.name": 1,
            "SubCategory._id": 1,
            "SubCategory.name": 1,
            "SubSubCategory._id": 1,
            "SubSubCategory.name": 1,
          },
        },
        { $sort: { createdAt: -1 } },
      ];

      if (!havePagination) {
        const userList = await User.aggregate(pipeline);
        res.status(200).json({ success: true, data: userList });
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
        // subcatId,
        // subsubCatId,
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
        // subcatId,
        // subsubCatId,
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
}

export default new UserController();
