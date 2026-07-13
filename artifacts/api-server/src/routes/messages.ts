import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable, messageUnreadCountsTable, usersTable } from "@workspace/db/schema";
import { eq, and, or, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /messages/conversations
router.get("/messages/conversations", requireAuth, async (req: AuthRequest, res) => {
  try {
    const convos = await db.query.conversationsTable.findMany({
      where: or(eq(conversationsTable.user1Id, req.userId!), eq(conversationsTable.user2Id, req.userId!)),
      orderBy: desc(conversationsTable.lastMessageAt),
      limit: 50,
    });
    const otherUserIds = convos.map((c) => c.user1Id === req.userId ? c.user2Id : c.user1Id);
    const uniqueIds = [...new Set(otherUserIds)];
    const users = uniqueIds.length
      ? await db.query.usersTable.findMany({ where: or(...uniqueIds.map((id) => eq(usersTable.id, id))) })
      : [];
    const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
    res.json(convos.map((c) => {
      const otherId = c.user1Id === req.userId ? c.user2Id : c.user1Id;
      const other = uMap[otherId];
      return {
        id: c.id,
        otherUserId: otherId,
        otherUserName: other?.displayName || other?.username || "",
        otherUserAvatarUrl: other?.avatarUrl || null,
        lastMessage: c.lastMessage,
        lastMessageAt: c.lastMessageAt,
        createdAt: c.createdAt,
      };
    }));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /messages/conversations/:conversationId
router.get("/messages/conversations/:conversationId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const convo = await db.query.conversationsTable.findFirst({ where: eq(conversationsTable.id, String(req.params.conversationId)) });
    if (!convo || (convo.user1Id !== req.userId && convo.user2Id !== req.userId)) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Conversation not found", status: 404 } });
      return;
    }
    const msgs = await db.query.messagesTable.findMany({
      where: eq(messagesTable.conversationId, convo.id),
      orderBy: desc(messagesTable.createdAt),
      limit: 100,
    });
    // Mark as read
    await db.update(messagesTable).set({ isRead: true }).where(
      and(eq(messagesTable.conversationId, convo.id), eq(messagesTable.isRead, false))
    );
    res.json(msgs.reverse().map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      content: m.content,
      imageUrls: m.imageUrls,
      isRead: m.isRead,
      createdAt: m.createdAt,
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /messages/send
router.post("/messages/send", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { recipientId, content, imageUrls } = req.body;
    if (!recipientId || (!content && !(imageUrls?.length))) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "recipientId and content or imageUrls required", status: 400 } });
      return;
    }
    // Find or create conversation
    let convo = await db.query.conversationsTable.findFirst({
      where: or(
        and(eq(conversationsTable.user1Id, req.userId!), eq(conversationsTable.user2Id, recipientId)),
        and(eq(conversationsTable.user1Id, recipientId), eq(conversationsTable.user2Id, req.userId!)),
      ),
    });
    if (!convo) {
      const [created] = await db.insert(conversationsTable).values({ user1Id: req.userId!, user2Id: recipientId }).returning();
      convo = created;
    }
    const [message] = await db.insert(messagesTable).values({
      conversationId: convo.id,
      senderId: req.userId!,
      content,
      imageUrls: imageUrls || [],
    }).returning();
    // Update conversation last message
    await db.update(conversationsTable).set({ lastMessage: content || "📷 Image", lastMessageAt: new Date() }).where(eq(conversationsTable.id, convo.id));
    res.status(201).json(message);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /messages/unread-count
router.get("/messages/unread-count", requireAuth, async (req: AuthRequest, res) => {
  try {
    const convos = await db.query.conversationsTable.findMany({
      where: or(eq(conversationsTable.user1Id, req.userId!), eq(conversationsTable.user2Id, req.userId!)),
    });
    const convoIds = convos.map((c) => c.id);
    if (convoIds.length === 0) { res.json({ count: 0 }); return; }
    const unreadMsgs = await db.query.messagesTable.findMany({
      where: and(
        eq(messagesTable.isRead, false),
      ),
    });
    const count = unreadMsgs.filter((m) => convoIds.includes(m.conversationId) && m.senderId !== req.userId).length;
    res.json({ count });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
