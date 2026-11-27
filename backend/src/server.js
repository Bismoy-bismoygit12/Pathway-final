import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import pool from "./config/db.js";
import { runMigrations } from "./config/migrate.js";
import { initializeSuperAdmin } from "./services/superAdminInit.js";

import authRoutes from "./routes/authRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import doctorPortalRoutes from "./routes/doctorPortalRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import goalRoutes from "./routes/goalRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import cmsRoutes from "./routes/cmsRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" }
    })
);

const configuredOrigins = [
    process.env.FRONTEND_URL,
    process.env.CLIENT_URL,
    ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : []),
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : []),
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:5173"
]
    .map((o) => o?.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const DEV_LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i;
const VERCEL_ORIGIN_REGEX = /^https:\/\/([a-z0-9-]+\.)+vercel\.app$/i;

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            const normalizedOrigin = origin.replace(/\/+$/, "");
            if (configuredOrigins.includes(normalizedOrigin) || VERCEL_ORIGIN_REGEX.test(normalizedOrigin)) {
                return callback(null, true);
            }
            if (process.env.NODE_ENV !== "production") {
                if (
                    DEV_LOCAL_ORIGIN_REGEX.test(normalizedOrigin) ||
                    normalizedOrigin.endsWith(".netlify.app")
                ) {
                    return callback(null, true);
                }
            }
            return callback(new Error("Origin not allowed by CORS"));
        },
        credentials: true
    })
);

app.use(express.json({ limit: "2mb" }));

// Serve ONLY public CMS media assets; private documents/reports are NEVER served statically
app.use("/uploads/media", express.static(path.resolve(process.cwd(), "uploads", "media")));

let initPromise = null;
export function ensureBackendInitialized() {
    if (!initPromise) {
        initPromise = (async () => {
            await runMigrations();
            await initializeSuperAdmin();
        })().catch((err) => {
            initPromise = null;
            console.error("Backend initialization error:", err.message);
            throw err;
        });
    }
    return initPromise;
}

// Ensure migrations & Super Admin bootstrap run on first request in serverless mode too
app.use("/api", async (req, res, next) => {
    if (req.path === "/health") return next();
    try {
        await ensureBackendInitialized();
        next();
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Database initialization failed."
        });
    }
});

// Root route
app.get("/", (req, res) => {
    res.json({
        success: true,
        name: "Pathway Healthcare API",
        status: "Online",
        version: "2.0.0"
    });
});

// Mounted APIs
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/doctor", doctorPortalRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/cms", cmsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/admin", adminRoutes);

// Backend health check (reports app & MySQL connectivity without sensitive info)
app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1 AS ok");
        return res.json({
            success: true,
            message: "Pathway Backend is running!",
            status: "Online",
            database: "connected"
        });
    } catch (error) {
        console.error("Health check database error:", error.message);
        return res.status(503).json({
            success: false,
            message: "Pathway Backend is running, but database connectivity failed.",
            status: "Degraded",
            database: "disconnected"
        });
    }
});

// Database health check
app.get("/api/db-health", async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT DATABASE() AS database_name, NOW() AS server_time"
        );
        res.json({
            success: true,
            database: rows[0].database_name,
            serverTime: rows[0].server_time
        });
    } catch (error) {
        console.error("Database Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Database connection failed."
        });
    }
});

// Global JSON error handler
app.use((err, req, res, next) => {
    console.error("Unhandled Server Error:", err.message);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal server error."
    });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        const connection = await pool.getConnection();
        console.log("MySQL Database connected successfully!");
        connection.release();

        await ensureBackendInitialized();

        app.listen(PORT, () => {
            console.log(`Pathway Backend running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to connect to MySQL:", error.message);
        process.exit(1);
    }
}

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
    startServer();
}

export default app;
