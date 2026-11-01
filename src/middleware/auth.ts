// import { Request, Response, NextFunction } from "express";
// import jwt from "jsonwebtoken";
// import User from "../model/user";
// const isAuthenticated = async (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   try {
//     const token =
//       req.cookies?.token || req.headers.authorization?.split(" ")[1];
//     if (!token) {
//       return res.status(401).json({
//         success: false,
//         message: "Unauthorized: No token provided",
//       });
//     }
//     const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
//     const user = await User.findById((decoded as any).id);
//     if (!user) {
//       return res.status(401).json({
//         success: false,
//         message: "Unauthorized: User not found",
//       });
//     }

//     (req as any).user = {
//       id: user._id,
//       fullname: user.fullname,
//       username: user.username,
//       userlevel: user.userlevel,
//       phoneNo: user.phoneNo,
//       profilePic: user.profilePic,
//     };

//     next();
//   } catch (error) {
//     return res.status(401).json({
//       success: false,
//       message: "Unauthorized: Invalid token",
//     });
//   }
// };

// export default isAuthenticated;

// middleware/auth.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../model/user";

// Define the decoded token type
interface DecodedToken {
  id: string;
  userRole?: string;
  iat: number;
  exp: number;
}

// Define user type
interface UserPayload {
  id: string;
  fullname: string;
  username: string;
  userRole: string;
  phoneNo?: string;
  profilePic?: any[];
  _id?: string;
  loginStep?: number;
  catId?: string;
  subcatId?: string;
  subsubCatId?: string[];
}

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}

const isAuthenticated = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Get token from cookie or Authorization header
    const token =
      req.cookies?.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: No token provided",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    ) as DecodedToken;

    // Find user
    const user = await User.findById(decoded.id).select(
      "-password -resetPasswordToken -resetPasswordExpire",
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User not found",
      });
    }

    // Set user in request
    req.user = {
      id: user._id.toString(),
      _id: user._id.toString(),
      fullname: user.fullname,
      username: user.username,
      userRole: user.userRole || "user",
      phoneNo: user.phoneNo,
      profilePic: user.profilePic,
      loginStep: user.loginStep as number,
      catId: user.catId?.toString(),
      subcatId: user.subcatId?.toString(),
      subsubCatId: user.subsubCatId?.map((id) => id.toString()) ?? [],
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Invalid token",
    });
  }
};

// Restrict a route to specific userRole(s). Must run after isAuthenticated.
export const authorize =
  (...allowedRoles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.userRole)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You do not have access to this resource",
      });
    }
    next();
  };

export default isAuthenticated;
