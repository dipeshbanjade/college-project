import { Request, Response, NextFunction } from "express";
import User from "../model/user";
import { IUser } from "../TInterface/interfaceList";
import sendJwtToken from "../utils/jwtToken";
import jwt from "jsonwebtoken";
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
      } = req.body;
      // TODO validation here
      console.log(req.body, "reached register");
      const user = (await User.create({
        fullname,
        username,
        password,
        userRole,
        loginStep,
      })) as IUser;
      sendJwtToken(user, 201, res);
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message + " " + process.env.JWT_SECRET,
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
      sendJwtToken(user, 200, res);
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

  async getUserSubjects() {}
}

export default new UserController();
