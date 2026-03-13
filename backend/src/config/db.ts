import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI as string);
    console.log("Database Connected");
  } catch (err) {
    console.error("DB connection Failed", err);
    process.exit(1);
  }
};
export default connectDB;
