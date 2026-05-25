import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../model/user";
const isAuthenticated = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token =
      req.cookies?.token || req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: No token provided",
      });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    const user = await User.findById((decoded as any).id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User not found",
      });
    }

    (req as any).user = {
      id: user._id,
      fullname: user.fullname,
      username: user.username,
      userlevel: user.userlevel,
      phoneNo: user.phoneNo,
      profilePic: user.profilePic,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Invalid token",
    });
  }
};

export default isAuthenticated;
