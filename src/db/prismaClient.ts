import path from "path";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// Load env vars here too, not just in the entry file — ES imports are
// hoisted above regular statements, so an entry file's own dotenv.config()
// call can run AFTER this module (and the adapter below) has already read
// process.env, silently falling back to defaults (wrong DB port, etc.).
dotenv.config({ path: path.resolve(process.cwd(), "src", ".env") });

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "elearning",
});

const prisma = new PrismaClient({ adapter });

export const connectDb = async (): Promise<void> => {
  await prisma.$connect();
  console.log("Database is connected.");
};

export default prisma;
