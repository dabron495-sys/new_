import { Router } from "express";
import { db } from "@workspace/db";
import { livestreamsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireCreator, optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /livestreams
router.get("/livestreams", optionalAuth, async (_req, res) => {
  try {
    const streams = await db.query.livestreamsTable.findMany({
      where: eq(livestreamsTable.status, "active"),
      orderBy: desc(livestreamsTable.startedAt),
    });
    res.json(streams.map(toStream));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /livestreams
router.post("/livestreams", requireCreator, async (req: AuthRequest, res) => {
  try {
    const { title, visibility } = req.body;
    // End any existing active stream for this creator
    await db.update(livestreamsTable).set({ status: "ended", endedAt: new Date() })
      .where(eq(livestreamsTable.creatorId, req.userId!));
    const streamToken = `stream_${req.userId!.slice(0, 8)}_${Date.now()}`;
    const [stream] = await db.insert(livestreamsTable).values({
      creatorId: req.userId!,
      title: title || null,
      visibility: visibility || "public",
      status: "active",
      streamUrl: `/live/${streamToken}`,
    }).returning();
    res.status(201).json(toStream(stream));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /livestreams/:streamId
router.get("/livestreams/:streamId", optionalAuth, async (req, res) => {
  try {
    const stream = await db.query.livestreamsTable.findFirst({ where: eq(livestreamsTable.id, String(req.params.streamId)) });
    if (!stream) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Stream not found", status: 404 } });
      return;
    }
    res.json(toStream(stream));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// DELETE /livestreams/:streamId
router.delete("/livestreams/:streamId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const stream = await db.query.livestreamsTable.findFirst({ where: eq(livestreamsTable.id, String(req.params.streamId)) });
    if (!stream || stream.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your stream", status: 403 } });
      return;
    }
    const duration = Math.floor((Date.now() - stream.startedAt.getTime()) / 1000);
    await db.update(livestreamsTable).set({ status: "ended", endedAt: new Date(), duration }).where(eq(livestreamsTable.id, stream.id));
    res.json({ message: "Stream ended" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function toStream(s: any) {
  return {
    id: s.id,
    creatorId: s.creatorId,
    title: s.title,
    visibility: s.visibility,
    status: s.status,
    viewerCount: s.viewerCount,
    duration: s.duration,
    streamUrl: s.streamUrl,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
  };
}

export default router;
