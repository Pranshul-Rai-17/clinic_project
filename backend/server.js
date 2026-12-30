
import express from "express";
import helmet from "helmet";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import { createSessionMiddleware } from "./config/session.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import { createNetlifyOnly } from "./middleware/netlifyOnly.js";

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

// No CORS on purpose: the website and /api share one address.
app.use(helmet());

// Before anything reads the request, so a refused one does no work.
app.use("/api", createNetlifyOnly());

// TEMPORARY: measures the right TRUST_PROXY value. Logs positions, never addresses. Remove after.
app.use("/api", (req, _res, next) => {
  const chain = (req.get("x-forwarded-for") ?? "").split(",").map((ip) => ip.trim());
  const at = chain.lastIndexOf(req.get("x-nf-client-connection-ip"));
  console.log(`proxy chain: ${chain.length} entries, TRUST_PROXY should be ${at < 0 ? "unknown" : chain.length - at}`);
  next();
});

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

// Must stay after every route
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
