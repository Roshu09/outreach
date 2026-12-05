import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import healthRoutes from "./routes/health.js";
import startupRoutes from "./routes/startups.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
app.use("/api/health", healthRoutes);
app.use("/api/startups", startupRoutes);

app.listen(port, () => console.log(`API running on port ${port}`));
connectDB(process.env.MONGODB_URI);
