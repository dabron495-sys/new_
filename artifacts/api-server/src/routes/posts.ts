import { Router } from "express";
import { db } from "@workspace/db";
import { postsTable, postLikesTable, commentsTable, usersTable, subscriptionsTable, followsTable } from "@workspace/db/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { requireAuth, requireCreator, optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

function toPost(p: any, creator: any, isLiked: boolean, isLocked: boolean) {
  return {
    id: p.id,
    content: p.content,
    mediaUrls: p.mediaUrls || [],
    mediaType: p.mediaType,
    visibility: p.visibility,
    hasContentWarning: p.hasContentWarning,
    contentWarningText: p.contentWarningText,
    likeCount: p.likeCount,
    commentCount: p.commentCount,
    isLiked,
    isLocked,
    creatorId: p.creatorId,
    creatorName: creator?.displayName || creator?.username || "",
    creatorUsername: creator?.username || "",
    creatorAvatarUrl: creator?.avatarUrl || null,
    creatorVerified: creator?.isVerified || false,
    createdAt: p.createdAt,
  };
}

// GET /posts/feed
router.get("/posts/feed", requireAuth, async (req: AuthRequest, res) => {
  try {
    const follows = await db.query.followsTable.findMany({ where: eq(followsTable.followerId, req.userId!) });
    const followingIds = follows.map((f) => f.followingId);

    if (followingIds.length === 0) {
      res.json([]);
      return;
    }

    const posts = await db.query.postsTable.findMany({
      where: inArray(postsTable.creatorId, followingIds),
      orderBy: desc(postsTable.createdAt),
      limit: 50,
    });

    const creatorIds = [...new Set(posts.map((p) => p.creatorId))];
    const creators = creatorIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) }) : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));

    const postIds = posts.map((p) => p.id);
    const likes = postIds.length
      ? await db.query.postLikesTable.findMany({ where: and(inArray(postLikesTable.postId, postIds), eq(postLikesTable.userId, req.userId!)) })
      : [];
    const likedSet = new Set(likes.map((l) => l.postId));

    const subs = await db.query.subscriptionsTable.findMany({ where: and(eq(subscriptionsTable.subscriberId, req.userId!), eq(subscriptionsTable.status, "active")) });
    const subbedCreators = new Set(subs.map((s) => s.creatorId));

    res.json(posts.map((p) => {
      const isLocked = p.visibility === "subscribers_only" && !subbedCreators.has(p.creatorId);
      return toPost(p, cMap[p.creatorId], likedSet.has(p.id), isLocked);
    }));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /posts
router.post("/posts", requireCreator, async (req: AuthRequest, res) => {
  try {
    const { content, mediaUrls, mediaType, visibility, hasContentWarning, contentWarningText } = req.body;
    const [post] = await db.insert(postsTable).values({
      content,
      mediaUrls: mediaUrls || [],
      mediaType,
      visibility: visibility || "public",
      hasContentWarning: hasContentWarning || false,
      contentWarningText,
      creatorId: req.userId!,
    }).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.status(201).json(toPost(post, creator, false, false));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /posts/:postId
router.get("/posts/:postId", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const post = await db.query.postsTable.findFirst({ where: eq(postsTable.id, String(req.params.postId)) });
    if (!post) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found", status: 404 } });
      return;
    }
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, post.creatorId) });
    let isLiked = false;
    let isLocked = post.visibility === "subscribers_only";
    if (req.userId) {
      const like = await db.query.postLikesTable.findFirst({
        where: and(eq(postLikesTable.postId, post.id), eq(postLikesTable.userId, req.userId!)),
      });
      isLiked = !!like;
      if (post.visibility === "subscribers_only") {
        const sub = await db.query.subscriptionsTable.findFirst({
          where: and(eq(subscriptionsTable.subscriberId, req.userId!), eq(subscriptionsTable.creatorId, post.creatorId), eq(subscriptionsTable.status, "active")),
        });
        isLocked = !sub;
      }
    }
    res.json(toPost(post, creator, isLiked, isLocked));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// PATCH /posts/:postId
router.patch("/posts/:postId", requireCreator, async (req: AuthRequest, res) => {
  try {
    const post = await db.query.postsTable.findFirst({ where: eq(postsTable.id, String(req.params.postId)) });
    if (!post || post.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your post", status: 403 } });
      return;
    }
    const { content, mediaUrls, visibility, hasContentWarning, contentWarningText } = req.body;
    const [updated] = await db.update(postsTable).set({
      ...(content !== undefined && { content }),
      ...(mediaUrls !== undefined && { mediaUrls }),
      ...(visibility !== undefined && { visibility }),
      ...(hasContentWarning !== undefined && { hasContentWarning }),
      ...(contentWarningText !== undefined && { contentWarningText }),
      updatedAt: new Date(),
    }).where(eq(postsTable.id, post.id)).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.json(toPost(updated, creator, false, false));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// DELETE /posts/:postId
router.delete("/posts/:postId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const post = await db.query.postsTable.findFirst({ where: eq(postsTable.id, String(req.params.postId)) });
    if (!post) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Post not found", status: 404 } }); return; }
    if (post.creatorId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your post", status: 403 } }); return;
    }
    await db.delete(postsTable).where(eq(postsTable.id, post.id));
    res.json({ message: "Post deleted" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /posts/:postId/like
router.post("/posts/:postId/like", requireAuth, async (req: AuthRequest, res) => {
  try {
    const existing = await db.query.postLikesTable.findFirst({
      where: and(eq(postLikesTable.postId, String(req.params.postId)), eq(postLikesTable.userId, req.userId!)),
    });
    if (existing) {
      await db.delete(postLikesTable).where(eq(postLikesTable.id, existing.id));
      await db.update(postsTable).set({ likeCount: sql`GREATEST(0, like_count - 1)` }).where(eq(postsTable.id, String(req.params.postId)));
      res.json({ message: "Unliked", liked: false });
    } else {
      await db.insert(postLikesTable).values({ postId: String(req.params.postId), userId: req.userId! });
      await db.update(postsTable).set({ likeCount: sql`like_count + 1` }).where(eq(postsTable.id, String(req.params.postId)));
      res.json({ message: "Liked", liked: true });
    }
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /posts/:postId/comments
router.get("/posts/:postId/comments", optionalAuth, async (req, res) => {
  try {
    const comments = await db.query.commentsTable.findMany({
      where: eq(commentsTable.postId, String(req.params.postId)),
      orderBy: desc(commentsTable.createdAt),
      limit: 50,
    });
    const userIds = [...new Set(comments.map((c) => c.userId))];
    const users = userIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, userIds) }) : [];
    const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
    res.json(comments.map((c) => ({
      id: c.id,
      postId: c.postId,
      userId: c.userId,
      userDisplayName: uMap[c.userId]?.displayName || uMap[c.userId]?.username || "",
      userAvatarUrl: uMap[c.userId]?.avatarUrl || null,
      content: c.content,
      createdAt: c.createdAt,
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /posts/:postId/comments
router.post("/posts/:postId/comments", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    if (!content) { res.status(400).json({ error: { code: "INVALID_INPUT", message: "content required", status: 400 } }); return; }
    const [comment] = await db.insert(commentsTable).values({ postId: String(req.params.postId), userId: req.userId!, content }).returning();
    await db.update(postsTable).set({ commentCount: sql`comment_count + 1` }).where(eq(postsTable.id, String(req.params.postId)));
    res.status(201).json(comment);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
