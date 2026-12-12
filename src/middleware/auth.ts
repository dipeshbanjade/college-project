// middleware/auth.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../db/prismaClient";

// Define the decoded token type
interface DecodedToken {
  id: number;
  userRole?: string;
  iat: number;
  exp: number;
}

// Define user type
interface UserPayload {
  id: number;
  fullname: string;
  username: string;
  userRole: string;
  phoneNo?: string | null;
  profilePic?: { public_id: string | null; url: string | null }[];
  _id?: number;
  loginStep?: number;
  catId?: number | null;
  subcatId?: number | null;
  subsubCatId?: number[];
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
    const user = await prisma.user.findUnique({
      where: { id: Number(decoded.id) },
      include: { profilePics: true, subSubCategories: true },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User not found",
      });
    }

    // Set user in request
    req.user = {
      id: user.id,
      _id: user.id,
      fullname: user.fullname,
      username: user.username,
      userRole: user.userRole || "user",
      phoneNo: user.phoneNo,
      profilePic: user.profilePics.map((p) => ({
        public_id: p.publicId,
        url: p.url,
      })),
      loginStep: user.loginStep,
      catId: user.catId,
      subcatId: user.subcatId,
      subsubCatId: user.subSubCategories.map((x) => x.subSubCategoryId),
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
