import app from "./app";
import databaseConnect from "./db/dbConnect";
import dotenv from "dotenv";
import path from "path";
const envPath = path.resolve(process.cwd(), "src", ".env");
dotenv.config({ path: envPath });
databaseConnect().catch((error) => {
  console.error("Database connection failed:", error);
  process.exit(1);
});
const PORT = process.env.PORT || 8093;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Test the server at http://localhost:${PORT}/test`);
  console.log(
    `Try registering at http://localhost:${PORT}/api/mobile-api/register`,
  );
});
