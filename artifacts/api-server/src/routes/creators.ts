import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  productsTable,
  servicesTable,
  postsTable,
  subscriptionSettingsTable,
  subscriptionsTable,
  followsTable,
  ordersTable,
} from "@workspace/db/schema";
import { eq, and, desc, inArray, sql } from "drizzle-orm";
import { optionalAuth, requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// POST /creators/:creatorId/follow — matches OpenAPI contract (alias of /users/:creatorId/follow)
router.post("/creators/:creatorId/follow", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { creatorId } = req.params as { creatorId: string };
    if (creatorId === req.userId) {
      res.status(400).json({ error: { code: "SELF_FOLLOW", message: "Cannot follow yourself", status: 400 } });
      return;
    }
    const existing = await db.query.followsTable.findFirst({
      where: and(eq(followsTable.followerId, req.userId!), eq(followsTable.followingId, creatorId)),
    });
    if (!existing) {
      await db.insert(followsTable).values({ followerId: req.userId!, followingId: creatorId });
      await db.update(usersTable).set({ followerCount: sql`follower_count + 1` }).where(eq(usersTable.id, creatorId));
      await db.update(usersTable).set({ followingCount: sql`following_count + 1` }).where(eq(usersTable.id, req.userId!));
    }
    res.json({ message: "Following" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /creators/:creatorId/unfollow — matches OpenAPI contract (alias of DELETE /users/:creatorId/follow)
router.post("/creators/:creatorId/unfollow", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { creatorId } = req.params as { creatorId: string };
    const deleted = await db
      .delete(followsTable)
      .where(and(eq(followsTable.followerId, req.userId!), eq(followsTable.followingId, creatorId)))
      .returning();
    if (deleted.length > 0) {
      await db.update(usersTable).set({ followerCount: sql`GREATEST(0, follower_count - 1)` }).where(eq(usersTable.id, creatorId));
      await db.update(usersTable).set({ followingCount: sql`GREATEST(0, following_count - 1)` }).where(eq(usersTable.id, req.userId!));
    }
    res.json({ message: "Unfollowed" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /creators/featured
router.get("/creators/featured", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const creators = await db.query.usersTable.findMany({
      where: eq(usersTable.role, "creator"),
      orderBy: desc(usersTable.followerCount),
      limit: 8,
    });
    const creatorIds = creators.map((c) => c.id);
    // Count products per creator
    const products = creatorIds.length
      ? await db.query.productsTable.findMany({ where: inArray(productsTable.creatorId, creatorIds) })
      : [];
    const pCountMap: Record<string, number> = {};
    products.forEach((p) => { pCountMap[p.creatorId] = (pCountMap[p.creatorId] || 0) + 1; });

    let followingSet = new Set<string>();
    if (req.userId) {
      const follows = await db.query.followsTable.findMany({ where: eq(followsTable.followerId, req.userId) });
      followingSet = new Set(follows.map((f) => f.followingId));
    }

    res.json(creators.map((c) => ({
      id: c.id,
      username: c.username,
      displayName: c.displayName,
      avatarUrl: c.avatarUrl,
      bio: c.bio,
      isVerified: c.isVerified,
      followerCount: c.followerCount,
      productCount: pCountMap[c.id] || 0,
      isFollowing: followingSet.has(c.id),
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /creators/:username
router.get("/creators/:username", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.username, String(req.params.username)) });
    if (!creator) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Creator not found", status: 404 } });
      return;
    }

    const [products, services, posts, subSettings] = await Promise.all([
      db.query.productsTable.findMany({
        where: and(eq(productsTable.creatorId, creator.id), eq(productsTable.status, "published")),
        orderBy: desc(productsTable.createdAt),
        limit: 20,
      }),
      db.query.servicesTable.findMany({
        where: and(eq(servicesTable.creatorId, creator.id), eq(servicesTable.status, "published")),
        orderBy: desc(servicesTable.createdAt),
        limit: 10,
      }),
      db.query.postsTable.findMany({
        where: eq(postsTable.creatorId, creator.id),
        orderBy: desc(postsTable.createdAt),
        limit: 20,
      }),
      db.query.subscriptionSettingsTable.findFirst({ where: eq(subscriptionSettingsTable.creatorId, creator.id) }),
    ]);

    let isFollowing = false;
    let isSubscribed = false;
    if (req.userId) {
      const follow = await db.query.followsTable.findFirst({
        where: and(eq(followsTable.followerId, req.userId), eq(followsTable.followingId, creator.id)),
      });
      isFollowing = !!follow;
      const sub = await db.query.subscriptionsTable.findFirst({
        where: and(eq(subscriptionsTable.subscriberId, req.userId), eq(subscriptionsTable.creatorId, creator.id), eq(subscriptionsTable.status, "active")),
      });
      isSubscribed = !!sub;
    }

    // Compute avg rating
    const allRatings = products.map((p) => parseFloat(p.avgRating || "0")).filter((r) => r > 0);
    const avgRating = allRatings.length ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length : 0;
    const totalSales = products.reduce((s, p) => s + p.salesCount, 0);

    res.json({
      id: creator.id,
      username: creator.username,
      displayName: creator.displayName,
      avatarUrl: creator.avatarUrl,
      bio: creator.bio,
      location: creator.location,
      isVerified: creator.isVerified,
      followerCount: creator.followerCount,
      isFollowing,
      isSubscribed,
      totalSales,
      avgRating: parseFloat(avgRating.toFixed(2)),
      products: products.map((p) => ({
        id: p.id, title: p.title, thumbnailUrl: p.thumbnailUrl,
        price: parseFloat(p.price), isFree: p.isFree,
        avgRating: parseFloat(p.avgRating || "0"), reviewCount: p.reviewCount,
        salesCount: p.salesCount, category: p.category, creatorId: creator.id,
        creatorName: creator.displayName, creatorVerified: creator.isVerified, createdAt: p.createdAt,
      })),
      services: services.map((s) => ({
        id: s.id, title: s.title, thumbnailUrl: s.thumbnailUrl,
        price: parseFloat(s.price), deliveryDays: s.deliveryDays,
        avgRating: parseFloat(s.avgRating || "0"), reviewCount: s.reviewCount,
        category: s.category, creatorId: creator.id,
        creatorName: creator.displayName, creatorVerified: creator.isVerified,
      })),
      posts: posts.map((p) => ({
        id: p.id, content: p.content, mediaUrls: p.mediaUrls,
        mediaType: p.mediaType, visibility: p.visibility,
        hasContentWarning: p.hasContentWarning, contentWarningText: p.contentWarningText,
        likeCount: p.likeCount, commentCount: p.commentCount,
        isLiked: false, isLocked: p.visibility === "subscribers_only" && !isSubscribed,
        creatorId: creator.id, creatorName: creator.displayName,
        creatorUsername: creator.username, creatorAvatarUrl: creator.avatarUrl,
        creatorVerified: creator.isVerified, createdAt: p.createdAt,
      })),
      subscriptionSettings: subSettings ? {
        isEnabled: subSettings.isEnabled,
        monthlyPrice: parseFloat(subSettings.monthlyPrice || "100"),
        welcomeMessage: subSettings.welcomeMessage,
        description: subSettings.description,
        subscriberCount: parseInt(subSettings.subscriberCount || "0"),
      } : null,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /creators/:creatorId/dashboard-stats
router.get("/creators/me/dashboard-stats", requireAuth, async (req: AuthRequest, res) => {
  try {
    const [products, services, followers, posts] = await Promise.all([
      db.query.productsTable.findMany({ where: eq(productsTable.creatorId, req.userId!) }),
      db.query.servicesTable.findMany({ where: eq(servicesTable.creatorId, req.userId!) }),
      db.query.followsTable.findMany({ where: eq(followsTable.followingId, req.userId!) }),
      db.query.postsTable.findMany({ where: eq(postsTable.creatorId, req.userId!) }),
    ]);
    const totalRevenue = products.reduce((s, p) => s + (p.salesCount * parseFloat(p.price || "0")), 0);
    res.json({
      totalRevenue: totalRevenue * 0.85,
      totalProducts: products.length,
      totalServices: services.length,
      totalFollowers: followers.length,
      totalPosts: posts.length,
      totalSales: products.reduce((s, p) => s + p.salesCount, 0),
      recentActivity: [],
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /creators/me/earnings-chart
router.get("/creators/me/earnings-chart", requireAuth, async (_req, res) => {
  try {
    // Return empty chart data for now
    res.json({ labels: [], data: [] });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
