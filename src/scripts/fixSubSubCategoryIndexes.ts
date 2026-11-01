import mongoose from "mongoose";
import path from "path";
import dotenv from "dotenv";

// .env lives in src/.env
dotenv.config({ path: path.join(__dirname, "..", ".env") });

async function run(): Promise<void> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI not set");

  await mongoose.connect(uri);
  const coll = mongoose.connection.collection("subsubcategories");

  const before = await coll.indexes();
  console.log("Current indexes:");
  console.dir(before, { depth: null });

  // Drop stale single-field unique indexes that the schema no longer declares.
  const staleNames = ["name_1", "subSubCategoryId_1"];
  for (const name of staleNames) {
    if (before.some((i) => i.name === name)) {
      await coll.dropIndex(name);
      console.log(`Dropped index: ${name}`);
    } else {
      console.log(`Index not present (skipped): ${name}`);
    }
  }

  const after = await coll.indexes();
  console.log("\nIndexes after cleanup:");
  console.dir(after, { depth: null });

  await mongoose.disconnect();
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
