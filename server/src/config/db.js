import mongoose from "mongoose";

export async function connectDB(uri) {
  if (!uri) {
    console.warn("MONGODB_URI is not set, running without a database");
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
  }
}
