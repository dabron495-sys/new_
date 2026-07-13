import { type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

if (process.env["NODE_ENV"] === "production" && !process.env["SESSION_SECRET"]) {
  throw new Error("SESSION_SECRET is required in production but was not set.");
}

const JWT_SECRET = process.env["SESSION_SECRET"] || "saba-dev-secret-change-in-prod";
const ACCESS_TOKEN_TTL = "24h";
const REFRESH_TOKEN_TTL = "30d";

export interface JwtPayload {
  userId: string;
  role: string;
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
}

export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_TTL });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

// ── Middleware ──────────────────────────────────────────────────────────────

export interface AuthRequest extends Request {
  userId?: string;
  userRole?: string;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const payload = verifyToken(token);
    req.userId = payload.userId;
    req.userRole = payload.role;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function requireCreator(req: AuthRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.userRole !== "creator" && req.userRole !== "admin") {
      res.status(403).json({ message: "Creator account required" });
      return;
    }
    next();
  });
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.userRole !== "admin") {
      res.status(403).json({ message: "Admin access required" });
      return;
    }
    next();
  });
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    next();
    return;
  }
  try {
    const payload = verifyToken(authHeader.slice(7));
    req.userId = payload.userId;
    req.userRole = payload.role;
  } catch {
    // ignore invalid token, treat as unauthenticated
  }
  next();
}

// ── Admin allowlist ─────────────────────────────────────────────────────────

/** Telegram numeric IDs that should always be granted the admin role on login. */
export function isAdminTelegramId(telegramId: number): boolean {
  const raw = process.env["ADMIN_TELEGRAM_IDS"] || "";
  const ids = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return ids.includes(String(telegramId));
}

// ── Telegram auth verification ─────────────────────────────────────────────
import crypto from "crypto";

export function verifyTelegramAuth(data: Record<string, string | number>): boolean {
  const botToken = process.env["TELEGRAM_BOT_TOKEN"] || "";
  if (!botToken) {
    // No bot token configured: only allow unverified logins outside production.
    if (process.env["NODE_ENV"] === "production") return false;
    return true;
  }

  const { hash, ...rest } = data;
  const checkStr = Object.keys(rest)
    .sort()
    .map((k) => `${k}=${rest[k]}`)
    .join("\n");

  const secretKey = crypto.createHash("sha256").update(botToken).digest();
  const hmac = crypto.createHmac("sha256", secretKey).update(checkStr).digest("hex");
  return hmac === hash;
}
