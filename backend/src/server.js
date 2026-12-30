import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import pool from "./config/db.js";
import { isAllowedOrigin } from "./config/origins.js";
import { runMigrations } from "./config/migrate.js";
import { initializeSuperAdmin } from "./services/superAdminInit.js";
import { ensurePreviewAccounts } from "./services/previewAccounts.js";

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
import videoRoutes from "./routes/videoRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import trainingRoutes from "./routes/trainingRoutes.js";
import assessmentRoutes from "./routes/assessmentRoutes.js";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" }
    })
);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            if (isAllowedOrigin(origin)) return callback(null, true);
            const err = new Error("Origin not allowed by CORS");
            err.status = 403;
            return callback(err);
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
            // Test backends only: does nothing unless PREVIEW_DEMO_ACCOUNTS=true is set.
            await ensurePreviewAccounts().catch((err) => console.error("Preview accounts error:", err.message));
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
app.use("/api/video", videoRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/training", trainingRoutes);
app.use("/api/assessments", assessmentRoutes);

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
    const status = Number(err.status || err.statusCode) || 500;
    console.error("Unhandled Server Error:", err.message);
    // Don't leak internal error details (SQL, stack, file paths) on 5xx responses.
    res.status(status).json({
        success: false,
        message: status >= 500 ? "Internal server error." : err.message || "Request failed."
    });
});

const PORT = process.env.PORT || 5000;

async function connectWithRetry() {
    let attempt = 0;
    // Keep retrying in the background: the API stays up and /api/health reports "Degraded"
    // instead of the whole process exiting (which made Railway restart-loop on DB hiccups).
    for (;;) {
        attempt += 1;
        try {
            const connection = await pool.getConnection();
            connection.release();
            console.log("MySQL Database connected successfully!");
            await ensureBackendInitialized();
            console.log("Database schema and migrations are ready.");
            return;
        } catch (error) {
            const waitMs = Math.min(30000, 2000 * attempt);
            console.error(
                `Database not ready (attempt ${attempt}): ${error.message}. Retrying in ${Math.round(waitMs / 1000)}s...`
            );
            await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
    }
}

function startServer() {
    app.listen(PORT, () => {
        console.log(`Pathway Backend running on port ${PORT}`);
    });
    connectWithRetry();
}

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason?.message || reason);
});
process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error?.message || error);
});

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
    startServer();
}

export default app;
