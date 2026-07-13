import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  signAccessToken,
  signRefreshToken,
  verifyToken,
  verifyTelegramAuth,
  requireAuth,
  isAdminTelegramId,
  type AuthRequest,
} from "../lib/auth";

const router = Router();

// POST /auth/telegram — login or register via Telegram
router.post("/auth/telegram", async (req, res) => {
  try {
    const { telegramData } = req.body as {
      telegramData: {
        id: number;
        first_name: string;
        last_name?: string | null;
        username?: string | null;
        photo_url?: string | null;
        auth_date: number;
        hash: string;
      };
    };

    if (!telegramData?.id) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "Invalid Telegram data", status: 400 } });
      return;
    }

    // Verify in production; skip in dev if no bot token
    const isValid = verifyTelegramAuth({
      id: telegramData.id,
      first_name: telegramData.first_name,
      ...(telegramData.last_name ? { last_name: telegramData.last_name } : {}),
      ...(telegramData.username ? { username: telegramData.username } : {}),
      ...(telegramData.photo_url ? { photo_url: telegramData.photo_url } : {}),
      auth_date: telegramData.auth_date,
      hash: telegramData.hash,
    });
    if (!isValid) {
      res.status(401).json({ error: { code: "AUTH_INVALID_TOKEN", message: "Telegram auth verification failed", status: 401 } });
      return;
    }

    const displayName = [telegramData.first_name, telegramData.last_name].filter(Boolean).join(" ");
    const username = telegramData.username || `user${telegramData.id}`;

    // Upsert user
    let user = await db.query.usersTable.findFirst({
      where: eq(usersTable.telegramId, telegramData.id),
    });

    if (!user) {
      // Check username uniqueness
      let finalUsername = username;
      const existingByUsername = await db.query.usersTable.findFirst({
        where: eq(usersTable.username, username),
      });
      if (existingByUsername) {
        finalUsername = `${username}${telegramData.id}`;
      }

      const [inserted] = await db
        .insert(usersTable)
        .values({
          telegramId: telegramData.id,
          username: finalUsername,
          displayName,
          avatarUrl: telegramData.photo_url ?? null,
          role: isAdminTelegramId(telegramData.id) ? "admin" : "buyer",
        })
        .returning();
      user = inserted;
    } else {
      // Update display name / avatar, and promote to admin if listed in ADMIN_TELEGRAM_IDS
      const shouldBeAdmin = isAdminTelegramId(telegramData.id) && user.role !== "admin";
      const [updated] = await db
        .update(usersTable)
        .set({
          displayName,
          avatarUrl: telegramData.photo_url ?? user.avatarUrl,
          ...(shouldBeAdmin ? { role: "admin" as const } : {}),
          updatedAt: new Date(),
        })
        .where(eq(usersTable.id, user.id))
        .returning();
      user = updated;
    }

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await db.update(usersTable).set({ refreshToken }).where(eq(usersTable.id, user.id));

    res.cookie("saba_refresh", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken, user: sanitizeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /auth/refresh
router.post("/auth/refresh", async (req, res) => {
  try {
    const token = req.cookies?.["saba_refresh"];
    if (!token) {
      res.status(401).json({ error: { code: "NO_REFRESH_TOKEN", message: "No refresh token", status: 401 } });
      return;
    }
    const payload = verifyToken(token);
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, payload.userId) });
    if (!user || user.refreshToken !== token) {
      res.status(401).json({ error: { code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token", status: 401 } });
      return;
    }

    const newPayload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(newPayload);
    const newRefresh = signRefreshToken(newPayload);

    await db.update(usersTable).set({ refreshToken: newRefresh }).where(eq(usersTable.id, user.id));

    res.cookie("saba_refresh", newRefresh, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken, user: sanitizeUser(user) });
  } catch {
    res.status(401).json({ error: { code: "INVALID_REFRESH_TOKEN", message: "Refresh token invalid or expired", status: 401 } });
  }
});

// POST /auth/logout
router.post("/auth/logout", requireAuth, async (req: AuthRequest, res) => {
  try {
    await db.update(usersTable).set({ refreshToken: null }).where(eq(usersTable.id, req.userId!));
    res.clearCookie("saba_refresh");
    res.json({ message: "Logged out" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /auth/me
router.get("/auth/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    if (!user) {
      res.status(404).json({ error: { code: "USER_NOT_FOUND", message: "User not found", status: 404 } });
      return;
    }
    res.json(sanitizeUser(user));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function sanitizeUser(user: any) {
  const { refreshToken: _rt, ...rest } = user;
  return rest;
}

export default router;
