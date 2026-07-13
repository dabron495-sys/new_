import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db/schema";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /notifications
router.get("/notifications", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { page = "1", limit = "20" } = req.query as any;
    const notifications = await db.query.notificationsTable.findMany({
      where: eq(notificationsTable.userId, req.userId!),
      orderBy: desc(notificationsTable.createdAt),
      limit: Math.min(parseInt(limit) || 20, 100),
      offset: ((parseInt(page) || 1) - 1) * (parseInt(limit) || 20),
    });
    res.json(notifications);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /notifications/mark-read
router.post("/notifications/mark-read", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { ids } = req.body;
    if (ids && Array.isArray(ids) && ids.length > 0) {
      await db.update(notificationsTable).set({ isRead: true })
        .where(and(eq(notificationsTable.userId, req.userId!)));
    } else {
      await db.update(notificationsTable).set({ isRead: true })
        .where(eq(notificationsTable.userId, req.userId!));
    }
    res.json({ message: "Marked as read" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /notifications/unread-count
router.get("/notifications/unread-count", requireAuth, async (req: AuthRequest, res) => {
  try {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(notificationsTable)
      .where(and(eq(notificationsTable.userId, req.userId!), eq(notificationsTable.isRead, false)));
    res.json({ count: Number(result[0]?.count || 0) });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
