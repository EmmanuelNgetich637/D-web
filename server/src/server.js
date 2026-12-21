
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import {
  pool,
  testDatabaseConnection,
} from "./config/database.js";

import { initializeDatabase } from "./config/initializeDatabase.js";

import telegramRoutes from "./routes/telegramRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import { startTelegramBot } from "./bot/telegramBot.js";

const app = express();

// Render runs Express behind a trusted reverse proxy.
app.set("trust proxy", 1);

const PORT = process.env.PORT || 5000;

// ============================================
// ENVIRONMENT VALIDATION
// ============================================

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing.");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing.");
}

// ============================================
// SECURITY MIDDLEWARE
// ============================================

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "10kb" }));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  })
);

// ============================================
// HEALTH CHECK
// ============================================

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "D-Money backend is running",
      database: "connected",
      environment: process.env.NODE_ENV || "development",
    });
  } catch (error) {
    console.error("Health check failed:", error.message);

    res.status(503).json({
      success: false,
      message: "Database unavailable",
    });
  }
});

// ============================================
// TELEGRAM ROUTES
// ============================================

app.use("/api/telegram", telegramRoutes);
app.use("/api/auth", authRoutes);

// ============================================
// 404 HANDLER
// ============================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ============================================
// GLOBAL ERROR HANDLER
// ============================================

app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// ============================================
// START SERVER
// ============================================

async function startServer() {
  let startupStage = "initialization";

  try {
    // DATABASE SCHEMAS
    startupStage = "Database schema initialization";

    console.log("Initializing database schemas...");

    await initializeDatabase();

    console.log("Database schemas initialized successfully.");

    // POSTGRESQL CONNECTION
    startupStage = "PostgreSQL connection";

    console.log("Checking PostgreSQL connection...");

    await testDatabaseConnection();

    console.log("PostgreSQL connection successful.");

    // TELEGRAM
    startupStage = "Telegram bot initialization";

    console.log("Starting Telegram bot...");

    await startTelegramBot();

    console.log("Telegram bot initialization completed.");

    // HTTP SERVER
    startupStage = "HTTP server startup";

    app.listen(PORT, "0.0.0.0", () => {
      console.log("------------------------------------");
      console.log("D-Money backend started successfully");
      console.log(`Port: ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
      console.log("------------------------------------");
    });

  } catch (error) {
    console.error("");
    console.error("====================================");
    console.error("D-MONEY BACKEND STARTUP FAILED");
    console.error("====================================");

    console.error("Stage:", startupStage);
    console.error("Error name:", error?.name || "Unknown");
    console.error("Error message:", error?.message || "No error message");
    console.error("Error code:", error?.code || "Not provided");

    console.error("Full error:", error);
    console.error("Stack:", error?.stack || "No stack available");

    console.error("====================================");

    process.exit(1);
  }
}

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);

  try {
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();
