import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";

export const hashPassword = (plain: string): Promise<string> =>
  bcrypt.hash(plain, 10);

export const comparePassword = (
  plain: string,
  hash: string,
): Promise<boolean> => bcrypt.compare(plain, hash);

export const signJwtForUser = (userId: number, userRole: string): string =>
  jwt.sign({ id: userId, userRole }, process.env.JWT_SECRET as string, {
    expiresIn: process.env.JWT_EXPIRES_TIME as SignOptions["expiresIn"],
  });
