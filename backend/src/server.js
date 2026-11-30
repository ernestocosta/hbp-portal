import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pool from "./config/database.js";
import apiRoutes from "./routes/api.js";
import { ensureSyncSchema, startSyncScheduler } from "./services/dnsSync.js";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:8086,http://SEU_SERVIDOR:8086").split(",");
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

const PgSession = connectPgSimple(session);
app.use(
  session({
    store: new PgSession({
      pool,
      tableName: "session",
      createTableIfMissing: true,
    }),
    name: "portal.sid",
    secret: process.env.SESSION_SECRET || "",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 8 * 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" && process.env.FORCE_HTTPS === "true",
      sameSite: "lax",
    },
  })
);

app.use("/api", apiRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error("[Server] Error:", err.message);
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "JSON malformado" });
  }
  res.status(500).json({ error: "Erro interno do servidor" });
});

async function start() {
  try {
    await ensureSyncSchema();
    startSyncScheduler();
  } catch (err) {
    console.error("[Sync] Não foi possível preparar a sincronização:", err.message);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log("[Server] Portal HBP running on port " + PORT);
  });
}

start();
