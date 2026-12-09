const DEV_LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i;
const VERCEL_ORIGIN_REGEX = /^https:\/\/([a-z0-9-]+\.)+vercel\.app$/i;

export function getConfiguredOrigins() {
    return [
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
}

/** Same rules as the CORS middleware: used to validate redirect targets too. */
export function isAllowedOrigin(origin) {
    if (!origin) return false;
    const normalized = String(origin).replace(/\/+$/, "");
    if (getConfiguredOrigins().includes(normalized) || VERCEL_ORIGIN_REGEX.test(normalized)) return true;
    if (process.env.NODE_ENV !== "production") {
        return DEV_LOCAL_ORIGIN_REGEX.test(normalized) || normalized.endsWith(".netlify.app");
    }
    return false;
}
