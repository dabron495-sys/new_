import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  followsTable,
  verificationApplicationsTable,
  walletsTable,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, requireCreator, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /users/:userId
router.get("/users/:userId", async (req, res) => {
  try {
    const user = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, String(req.params.userId)),
    });
    if (!user) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found", status: 404 } });
      return;
    }
    const { refreshToken: _rt, ...safe } = user as any;
    res.json(safe);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// PATCH /users/me/profile
router.patch("/users/me/profile", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { displayName, bio, location, avatarUrl } = req.body;
    const [updated] = await db
      .update(usersTable)
      .set({ displayName, bio, location, avatarUrl, updatedAt: new Date() })
      .where(eq(usersTable.id, req.userId!))
      .returning();
    const { refreshToken: _rt, ...safe } = updated as any;
    res.json(safe);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /users/me/become-creator
router.post("/users/me/become-creator", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    if (!user) { res.status(404).json({ error: { code: "NOT_FOUND", message: "User not found", status: 404 } }); return; }
    if (user.role === "creator" || user.role === "admin") {
      res.status(409).json({ error: { code: "ALREADY_CREATOR", message: "Already a creator", status: 409 } });
      return;
    }
    const [updated] = await db
      .update(usersTable)
      .set({ role: "creator", updatedAt: new Date() })
      .where(eq(usersTable.id, req.userId!))
      .returning();
    // Create wallet
    await db.insert(walletsTable).values({ creatorId: updated.id }).onConflictDoNothing();
    const { refreshToken: _rt, ...safe } = updated as any;
    res.json(safe);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /users/:creatorId/follow
router.post("/users/:creatorId/follow", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { creatorId } = req.params as { creatorId: string };
    if (creatorId === req.userId) {
      res.status(400).json({ error: { code: "SELF_FOLLOW", message: "Cannot follow yourself", status: 400 } });
      return;
    }
    const existing = await db.query.followsTable.findFirst({
      where: and(eq(followsTable.followerId, req.userId!), eq(followsTable.followingId, creatorId)),
    });
    if (existing) {
      res.status(409).json({ error: { code: "ALREADY_FOLLOWING", message: "Already following", status: 409 } });
      return;
    }
    await db.insert(followsTable).values({ followerId: req.userId!, followingId: creatorId });
    await db.update(usersTable).set({ followerCount: sql`follower_count + 1` }).where(eq(usersTable.id, creatorId));
    await db.update(usersTable).set({ followingCount: sql`following_count + 1` }).where(eq(usersTable.id, req.userId!));
    res.json({ message: "Following" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// DELETE /users/:creatorId/follow
router.delete("/users/:creatorId/follow", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { creatorId } = req.params as { creatorId: string };
    const deleted = await db
      .delete(followsTable)
      .where(and(eq(followsTable.followerId, req.userId!), eq(followsTable.followingId, creatorId)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: { code: "NOT_FOLLOWING", message: "Not following", status: 404 } });
      return;
    }
    await db.update(usersTable).set({ followerCount: sql`GREATEST(0, follower_count - 1)` }).where(eq(usersTable.id, creatorId));
    await db.update(usersTable).set({ followingCount: sql`GREATEST(0, following_count - 1)` }).where(eq(usersTable.id, req.userId!));
    res.json({ message: "Unfollowed" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /users/me/verification
router.post("/users/me/verification", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { profilePhotoUrl, selfiePhotoUrl, paymentProof } = req.body;
    if (!profilePhotoUrl || !selfiePhotoUrl) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "profilePhotoUrl and selfiePhotoUrl required", status: 400 } });
      return;
    }
    const [app] = await db
      .insert(verificationApplicationsTable)
      .values({ userId: req.userId!, profilePhotoUrl, selfiePhotoUrl, paymentProof })
      .returning();
    res.status(201).json(app);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /users/me/verification
router.get("/users/me/verification", requireAuth, async (req: AuthRequest, res) => {
  try {
    const app = await db.query.verificationApplicationsTable.findFirst({
      where: eq(verificationApplicationsTable.userId, req.userId!),
    });
    if (!app) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "No verification application found", status: 404 } });
      return;
    }
    res.json(app);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /verification/apply — matches OpenAPI contract (alias of POST /users/me/verification)
router.post("/verification/apply", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { profilePhotoUrl, selfiePhotoUrl, paymentProof } = req.body;
    if (!profilePhotoUrl || !selfiePhotoUrl) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "profilePhotoUrl and selfiePhotoUrl required", status: 400 } });
      return;
    }
    const [app] = await db
      .insert(verificationApplicationsTable)
      .values({ userId: req.userId!, profilePhotoUrl, selfiePhotoUrl, paymentProof })
      .returning();
    res.status(201).json(app);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /verification/my-status — matches OpenAPI contract (alias of GET /users/me/verification)
router.get("/verification/my-status", requireAuth, async (req: AuthRequest, res) => {
  try {
    const app = await db.query.verificationApplicationsTable.findFirst({
      where: eq(verificationApplicationsTable.userId, req.userId!),
    });
    if (!app) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "No verification application found", status: 404 } });
      return;
    }
    res.json(app);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
