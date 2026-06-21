import cors from "cors";
import express from "express";
import dotenv from "dotenv";
import path from "path";
import databaseConnect from "./db/dbConnect";
import userRoutes from "./routes/learner/userRoutes";
import allCategories from "./routes/admin/allCategories";
const envPath = path.resolve(process.cwd(), "src", ".env");
dotenv.config({ path: envPath });
const app = express();
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get("/test", (req, res) => {
  res.json({ message: "Server is working!" });
});
app.use("/api", userRoutes);
app.use("/api/admin", allCategories);
databaseConnect().catch((error) => {
  console.error("Database connection failed:", error);
  process.exit(1);
});

export default app;
