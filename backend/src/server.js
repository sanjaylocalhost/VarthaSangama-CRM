const path = require("path");
const os = require("os");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const newsRoutes = require("./routes/news");
const postRoutes = require("./routes/posts");
const videoRoutes = require("./routes/videos");
const adRoutes = require("./routes/ads");
const uploadRoutes = require("./routes/upload");

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers (allow cross-origin uploaded images) + block search engine indexing
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use((_req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  next();
});

// CORS
const defaultAllowedOrigins = [
  "http://localhost:5173",
  "http://localhost:4321",
  "https://varthasangama-crm.vercel.app",
  "https://varthasangama.com",
  "https://www.varthasangama.com",
];

const envAllowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const allowedOrigins = new Set([...defaultAllowedOrigins, ...envAllowedOrigins]);

if (process.env.VERCEL_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

const isDev = (process.env.NODE_ENV || "development") !== "production";

app.use(
  cors((req, callback) => {
    const rawOrigin = req.header("Origin");
    const origin = rawOrigin ? rawOrigin.replace(/\/+$/, "") : "";
    const reqHost = req.header("x-forwarded-host") || req.header("host") || "";

    let allowed = false;
    if (!origin || allowedOrigins.has(origin)) {
      allowed = true;
    } else if (isDev && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
      allowed = true;
    } else {
      try {
        if (reqHost && new URL(origin).host === reqHost) {
          allowed = true;
        }
      } catch {
        allowed = false;
      }
    }

    if (allowed) {
      return callback(null, { origin: true, credentials: true });
    }
    const err = new Error("Origin not allowed by CORS");
    err.statusCode = 403;
    return callback(err);
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many login attempts. Please try again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

const twoFaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many verification attempts. Please try again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api", apiLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/2fa", twoFaLimiter);

// Body parsing
app.use(express.json({ limit: "2mb" }));

// Static uploaded images (note: Vercel /tmp is ephemeral)
const uploadDir = process.env.VERCEL
  ? path.join(os.tmpdir(), "uploads")
  : path.resolve(__dirname, "../uploads");
app.use("/uploads", express.static(uploadDir));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "kannada-news-backend",
    timestamp: new Date().toISOString(),
  });
});

// Ensure DB connection on serverless cold starts
async function ensureDB(_req, _res, next) {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
}

// Routes
app.use("/api/auth", ensureDB, authRoutes);
app.use("/api/news", ensureDB, newsRoutes);
app.use("/api/posts", ensureDB, postRoutes);
app.use("/api/videos", ensureDB, videoRoutes);
app.use("/api/ads", ensureDB, adRoutes);
app.use("/api/upload", ensureDB, uploadRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || "Internal server error",
  });
});

async function start() {
  if (!process.env.JWT_SECRET) {
    console.warn("WARNING: JWT_SECRET is not set. Set it in backend/.env before using auth.");
  }
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

if (!process.env.VERCEL) {
  start();
}

module.exports = app;
