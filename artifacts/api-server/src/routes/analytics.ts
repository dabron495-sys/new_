import { Router } from "express";
import { db } from "@workspace/db";
import {
  ordersTable,
  productsTable,
  followsTable,
  subscriptionsTable,
  walletTransactionsTable,
  walletsTable,
  postsTable,
} from "@workspace/db/schema";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import { requireCreator, type AuthRequest } from "../lib/auth";

const router = Router();

function startOfPeriod(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET /analytics/revenue
router.get("/analytics/revenue", requireCreator, async (req: AuthRequest, res) => {
  try {
    const wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, req.userId!) });
    const last30 = await db.query.walletTransactionsTable.findMany({
      where: and(
        eq(walletTransactionsTable.walletId, wallet?.id ?? ""),
        eq(walletTransactionsTable.direction, "credit"),
        gte(walletTransactionsTable.createdAt, startOfPeriod(30)),
      ),
      orderBy: desc(walletTransactionsTable.createdAt),
    });
    const totalRevenue30 = last30.reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const byDay: Record<string, number> = {};
    for (const t of last30) {
      const day = t.createdAt.toISOString().slice(0, 10);
      byDay[day] = (byDay[day] ?? 0) + parseFloat(t.amount);
    }
    res.json({
      totalRevenue30Days: totalRevenue30,
      totalEarned: wallet ? parseFloat(wallet.totalEarned) : 0,
      availableBalance: wallet ? parseFloat(wallet.availableBalance) : 0,
      pendingBalance: wallet ? parseFloat(wallet.pendingBalance) : 0,
      byDay: Object.entries(byDay).map(([date, amount]) => ({ date, amount })).sort((a, b) => a.date.localeCompare(b.date)),
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /analytics/sales
router.get("/analytics/sales", requireCreator, async (req: AuthRequest, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.creatorId, req.userId!),
      orderBy: desc(productsTable.salesCount),
    });
    const totalSales = products.reduce((s, p) => s + p.salesCount, 0);
    const totalViews = products.reduce((s, p) => s + p.viewCount, 0);
    const recentOrders = await db.query.ordersTable.findMany({
      where: and(eq(ordersTable.sellerId, req.userId!), eq(ordersTable.status, "completed")),
      orderBy: desc(ordersTable.createdAt),
      limit: 50,
    });
    res.json({
      totalSales,
      totalViews,
      conversionRate: totalViews > 0 ? ((totalSales / totalViews) * 100).toFixed(1) : "0",
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        itemTitle: o.itemTitle,
        amount: parseFloat(o.amount),
        createdAt: o.createdAt,
      })),
      topProducts: products.slice(0, 5).map((p) => ({
        id: p.id,
        title: p.title,
        salesCount: p.salesCount,
        viewCount: p.viewCount,
        revenue: p.salesCount * parseFloat(p.price),
      })),
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /analytics/audience
router.get("/analytics/audience", requireCreator, async (req: AuthRequest, res) => {
  try {
    const [followers, subscribers] = await Promise.all([
      db.query.followsTable.findMany({
        where: eq(followsTable.followingId, req.userId!),
        orderBy: desc(followsTable.createdAt),
        limit: 100,
      }),
      db.query.subscriptionsTable.findMany({
        where: and(eq(subscriptionsTable.creatorId, req.userId!), eq(subscriptionsTable.status, "active")),
      }),
    ]);
    const newFollowers30 = followers.filter((f) => f.createdAt >= startOfPeriod(30)).length;
    res.json({
      totalFollowers: followers.length,
      newFollowers30Days: newFollowers30,
      activeSubscribers: subscribers.length,
      followerGrowth: followers
        .slice(0, 30)
        .map((f) => ({ date: f.createdAt.toISOString().slice(0, 10) }))
        .reduce((acc: Record<string, number>, { date }) => { acc[date] = (acc[date] ?? 0) + 1; return acc; }, {}),
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /analytics/engagement
router.get("/analytics/engagement", requireCreator, async (req: AuthRequest, res) => {
  try {
    const posts = await db.query.postsTable.findMany({
      where: eq(postsTable.creatorId, req.userId!),
      orderBy: desc(postsTable.createdAt),
      limit: 50,
    });
    const totalLikes = posts.reduce((s, p) => s + p.likeCount, 0);
    const totalComments = posts.reduce((s, p) => s + p.commentCount, 0);
    res.json({
      totalPosts: posts.length,
      totalLikes,
      totalComments,
      avgLikesPerPost: posts.length ? (totalLikes / posts.length).toFixed(1) : "0",
      avgCommentsPerPost: posts.length ? (totalComments / posts.length).toFixed(1) : "0",
      recentPosts: posts.slice(0, 10).map((p) => ({
        id: p.id,
        content: (p.content ?? "").slice(0, 80),
        likeCount: p.likeCount,
        commentCount: p.commentCount,
        createdAt: p.createdAt,
      })),
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /analytics/top-products
router.get("/analytics/top-products", requireCreator, async (req: AuthRequest, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.creatorId, req.userId!),
      orderBy: [desc(productsTable.salesCount), desc(productsTable.avgRating)],
      limit: 10,
    });
    res.json(products.map((p) => ({
      id: p.id,
      title: p.title,
      salesCount: p.salesCount,
      viewCount: p.viewCount,
      avgRating: parseFloat(p.avgRating),
      revenue: (p.salesCount * parseFloat(p.price)).toFixed(2),
      status: p.status,
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
