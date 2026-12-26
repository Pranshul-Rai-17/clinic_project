
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import { createSessionMiddleware } from "./config/session.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import authRoutes from "./routes/authRoutes.js";

dotenv.config();

// Connect to MongoDB before creating the session store.
await connectDB();

const app = express();

// Configure trusted reverse proxy when required by hosting.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);

  app.set(
    "trust proxy",
    Number.isInteger(hops) ? hops : process.env.TRUST_PROXY
  );
}

// Existing middleware
app.use(cors());
app.use(express.json());

app.use(createSessionMiddleware());

// Batch 3: Authentication routes
app.use("/api/auth", authRoutes);

// Existing appointment routes
app.use("/api/appointments", appointmentRoutes);

// Backend health check
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
