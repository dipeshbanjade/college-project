import mongoose from "mongoose";
const databaseConnect = async (): Promise<void> => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error(
      "MONGO_URI is not defined. Please set it in src/.env or in the environment.",
    );
    return;
  }

  try {
    const dbConn = await mongoose.connect(mongoUri);
    if (dbConn) {
      console.log("Database is connected.");
    }
  } catch (error) {
    console.log(`Errors  ${error}`);
  }
};
export default databaseConnect;
