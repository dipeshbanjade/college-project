import cors from "cors";
import express from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import YAML from "yaml";
import swaggerUi from "swagger-ui-express";
import cookieParser from "cookie-parser";
import { connectDb } from "./db/prismaClient";
import userRoutes from "./routes/learner/userRoutes";
import allCategories from "./routes/admin/allCategories";
import teacherRoutes from "./routes/admin/teacherRoutes";
import superadmin from "./routes/admin/superadmin";
import noticeRoutes from "./routes/noticeRoutes";
import examRoutes from "./routes/exam/examRoutes";
import companyProfileRoutes from "./routes/companyProfile/companyProfileRoutes";
const envPath = path.resolve(process.cwd(), "src", ".env");
dotenv.config({ path: envPath });
const app = express();
app.use(
  cors({
    origin: [
      "https://app.munsoftware.com",
      "http://localhost:5173",
      "http://localhost:3000",
      "http://localhost:8093",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
// Raised from Express's 100kb default — exam header logos/images are sent
// as base64 JSON, which blows past 100kb almost immediately.
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use("/assets", express.static(path.resolve(process.cwd(), "assets")));
app.use(cookieParser());
app.get("/test", (req, res) => {
  res.json({ message: "Server is working!" });
});

// Learner-facing API reference for the mobile team — served from the
// YAML source so it's reviewable/diffable, not generated at request time.
const openapiDocument = YAML.parse(
  fs.readFileSync(
    path.resolve(process.cwd(), "src", "docs", "openapi.yaml"),
    "utf8",
  ),
);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapiDocument));
app.get("/api-docs.json", (req, res) => res.json(openapiDocument));
app.use("/api", userRoutes);
app.use("/api/admin", allCategories);
app.use("/api/teacher", teacherRoutes);
app.use("/api/superadmin", superadmin);
app.use("/api/notices", noticeRoutes);
app.use("/api/exam", examRoutes);
app.use("/api/company-profile", companyProfileRoutes);
connectDb().catch((error) => {
  console.error("Database connection failed:", error);
  process.exit(1);
});

export default app;
