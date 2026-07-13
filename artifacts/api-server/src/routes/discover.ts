import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, usersTable, followsTable } from "@workspace/db/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

function toCard(p: any, creator: any) {
  return {
    id: p.id,
    title: p.title,
    thumbnailUrl: p.thumbnailUrl,
    price: parseFloat(p.price),
    isFree: p.isFree,
    avgRating: parseFloat(p.avgRating || "0"),
    reviewCount: p.reviewCount,
    salesCount: p.salesCount,
    category: p.category,
    isStaffPick: p.isStaffPick,
    creatorId: p.creatorId,
    creatorName: creator?.displayName || creator?.username || "",
    creatorAvatarUrl: creator?.avatarUrl || null,
    creatorVerified: creator?.isVerified || false,
    createdAt: p.createdAt,
  };
}

async function attachCreators(products: any[]) {
  const ids = [...new Set(products.map((p) => p.creatorId))];
  if (!ids.length) return {};
  const creators = await db.query.usersTable.findMany({ where: inArray(usersTable.id, ids) });
  return Object.fromEntries(creators.map((c) => [c.id, c]));
}

// GET /discover/trending — highest sales + views in last 7 days
router.get("/discover/trending", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.status, "published"),
      orderBy: [desc(productsTable.salesCount), desc(productsTable.viewCount)],
      limit: 20,
    });
    const cMap = await attachCreators(products);
    res.json(products.map((p) => toCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /discover/staff-picks
router.get("/discover/staff-picks", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: and(eq(productsTable.status, "published"), eq(productsTable.isStaffPick, true)),
      orderBy: desc(productsTable.createdAt),
      limit: 20,
    });
    const cMap = await attachCreators(products);
    res.json(products.map((p) => toCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /discover/new — newest arrivals
router.get("/discover/new", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.status, "published"),
      orderBy: desc(productsTable.createdAt),
      limit: 20,
    });
    const cMap = await attachCreators(products);
    res.json(products.map((p) => toCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /discover/featured — creators with most followers
router.get("/discover/featured", optionalAuth, async (_req, res) => {
  try {
    const creators = await db
      .select({
        id: usersTable.id,
        displayName: usersTable.displayName,
        username: usersTable.username,
        avatarUrl: usersTable.avatarUrl,
        bio: usersTable.bio,
        isVerified: usersTable.isVerified,
        followerCount: usersTable.followerCount,
        role: usersTable.role,
      })
      .from(usersTable)
      .where(and(eq(usersTable.role, "creator"), eq(usersTable.isActive, true)))
      .orderBy(desc(usersTable.followerCount))
      .limit(20);
    res.json(creators);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /discover/top-creators — alias
router.get("/discover/top-creators", optionalAuth, async (_req, res) => {
  try {
    const creators = await db
      .select({
        id: usersTable.id,
        displayName: usersTable.displayName,
        username: usersTable.username,
        avatarUrl: usersTable.avatarUrl,
        bio: usersTable.bio,
        isVerified: usersTable.isVerified,
        followerCount: usersTable.followerCount,
      })
      .from(usersTable)
      .where(and(eq(usersTable.role, "creator"), eq(usersTable.isActive, true)))
      .orderBy(desc(usersTable.followerCount))
      .limit(20);
    res.json(creators);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
