import dotenv from "dotenv";
import path from "path";
import databaseConnect from "../db/dbConnect";
import userRoutes from "../routes/learner/userRoutes";

const envPath = path.resolve(process.cwd(), "src", ".env");
dotenv.config({ path: envPath });

import express, { Application } from "express";

const app: Application = express();

// Middleware - ORDER MATTERS
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes - with /api prefix
app.use("/api/mobile-api", userRoutes);

// Test route to verify server is working
app.get("/test", (req, res) => {
  res.json({ message: "Server is working!" });
});

// Database connection with error handling
databaseConnect().catch((error) => {
  console.error("Database connection failed:", error);
  process.exit(1);
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Test the server at http://localhost:${PORT}/test`);
  console.log(
    `Try registering at http://localhost:${PORT}/api/mobile-api/register`,
  );
});
