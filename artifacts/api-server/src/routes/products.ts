import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  usersTable,
  reviewsTable,
  ordersTable,
  categoriesTable,
} from "@workspace/db/schema";
import { eq, and, desc, asc, ilike, gte, lte, sql, inArray } from "drizzle-orm";
import { requireAuth, requireCreator, optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

function toProductCard(p: any, creator: any) {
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
    creatorId: p.creatorId,
    creatorName: creator?.displayName || creator?.username || "",
    creatorAvatarUrl: creator?.avatarUrl || null,
    creatorVerified: creator?.isVerified || false,
    isStaffPick: p.isStaffPick,
    createdAt: p.createdAt,
  };
}

// GET /products/trending
router.get("/products/trending", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.status, "published"),
      orderBy: [desc(productsTable.salesCount), desc(productsTable.viewCount)],
      limit: 12,
    });
    const creatorIds = [...new Set(products.map((p) => p.creatorId))];
    const creators = creatorIds.length
      ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) })
      : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));
    res.json(products.map((p) => toProductCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /products/new
router.get("/products/new", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.status, "published"),
      orderBy: desc(productsTable.createdAt),
      limit: 12,
    });
    const creatorIds = [...new Set(products.map((p) => p.creatorId))];
    const creators = creatorIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) }) : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));
    res.json(products.map((p) => toProductCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /products/staff-picks
router.get("/products/staff-picks", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: and(eq(productsTable.status, "published"), eq(productsTable.isStaffPick, true)),
      orderBy: desc(productsTable.createdAt),
      limit: 12,
    });
    const creatorIds = [...new Set(products.map((p) => p.creatorId))];
    const creators = creatorIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) }) : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));
    res.json(products.map((p) => toProductCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /products/my
router.get("/products/my", requireCreator, async (req: AuthRequest, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: eq(productsTable.creatorId, req.userId!),
      orderBy: desc(productsTable.createdAt),
    });
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.json(products.map((p) => toProductCard(p, user)));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /products
router.get("/products", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { category, search, minPrice, maxPrice, freeOnly, sort, page = "1", limit = "20" } = req.query as any;
    const conditions: any[] = [eq(productsTable.status, "published")];
    if (category) conditions.push(eq(productsTable.category, category));
    if (search) conditions.push(ilike(productsTable.title, `%${search}%`));
    if (minPrice) conditions.push(gte(productsTable.price, minPrice));
    if (maxPrice) conditions.push(lte(productsTable.price, maxPrice));
    if (freeOnly === "true") conditions.push(eq(productsTable.isFree, true));

    const sortMap: any = {
      newest: [desc(productsTable.createdAt)],
      popular: [desc(productsTable.salesCount)],
      price_asc: [asc(productsTable.price)],
      price_desc: [desc(productsTable.price)],
      rating: [desc(productsTable.avgRating)],
    };
    const orderBy = sortMap[sort] || sortMap.newest;
    const pageNum = parseInt(page) || 1;
    const limitNum = Math.min(parseInt(limit) || 20, 100);
    const offset = (pageNum - 1) * limitNum;

    const [products, countResult] = await Promise.all([
      db.query.productsTable.findMany({
        where: and(...conditions),
        orderBy,
        limit: limitNum,
        offset,
      }),
      db.select({ count: sql<number>`count(*)` }).from(productsTable).where(and(...conditions)),
    ]);

    const creatorIds = [...new Set(products.map((p) => p.creatorId))];
    const creators = creatorIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) }) : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));

    const total = Number(countResult[0]?.count || 0);
    res.json({
      items: products.map((p) => toProductCard(p, cMap[p.creatorId])),
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /products
router.post("/products", requireCreator, async (req: AuthRequest, res) => {
  try {
    const { title, description, thumbnailUrl, fileUrl, price, isFree, category, tags } = req.body;
    if (!title || !description || !category) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "title, description, category required", status: 400 } });
      return;
    }
    const [product] = await db.insert(productsTable).values({
      title, description, thumbnailUrl, fileUrl,
      price: isFree ? "0" : String(price || 0),
      isFree: isFree || false,
      category,
      tags: tags || [],
      creatorId: req.userId!,
    }).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.status(201).json(toProductDetail(product, creator, []));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /products/:productId
router.get("/products/:productId", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const product = await db.query.productsTable.findFirst({
      where: eq(productsTable.id, String(req.params.productId)),
    });
    if (!product) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Product not found", status: 404 } });
      return;
    }
    // Increment view count
    await db.update(productsTable).set({ viewCount: sql`view_count + 1` }).where(eq(productsTable.id, product.id));
    const [creator, reviews] = await Promise.all([
      db.query.usersTable.findFirst({ where: eq(usersTable.id, product.creatorId) }),
      db.query.reviewsTable.findMany({ where: eq(reviewsTable.productId, product.id), limit: 10 }),
    ]);
    res.json(toProductDetail(product, creator, reviews));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// PATCH /products/:productId
router.patch("/products/:productId", requireCreator, async (req: AuthRequest, res) => {
  try {
    const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, String(req.params.productId)) });
    if (!product || product.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your product", status: 403 } });
      return;
    }
    const { title, description, thumbnailUrl, fileUrl, price, isFree, category, tags, status } = req.body;
    const [updated] = await db.update(productsTable).set({
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(thumbnailUrl !== undefined && { thumbnailUrl }),
      ...(fileUrl !== undefined && { fileUrl }),
      ...(price !== undefined && { price: String(price) }),
      ...(isFree !== undefined && { isFree }),
      ...(category !== undefined && { category }),
      ...(tags !== undefined && { tags }),
      ...(status !== undefined && { status }),
      updatedAt: new Date(),
    }).where(eq(productsTable.id, product.id)).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.json(toProductDetail(updated, creator, []));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// DELETE /products/:productId
router.delete("/products/:productId", requireCreator, async (req: AuthRequest, res) => {
  try {
    const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, String(req.params.productId)) });
    if (!product || product.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your product", status: 403 } });
      return;
    }
    await db.update(productsTable).set({ status: "archived", updatedAt: new Date() }).where(eq(productsTable.id, product.id));
    res.json({ message: "Product archived" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /products/:productId/publish
router.post("/products/:productId/publish", requireCreator, async (req: AuthRequest, res) => {
  try {
    const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, String(req.params.productId)) });
    if (!product || product.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your product", status: 403 } });
      return;
    }
    const [updated] = await db.update(productsTable).set({ status: "published", updatedAt: new Date() })
      .where(eq(productsTable.id, product.id)).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.json(toProductDetail(updated, creator, []));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /products/:productId/purchase — initiates an order
router.post("/products/:productId/purchase", requireAuth, async (req: AuthRequest, res) => {
  try {
    const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, String(req.params.productId)) });
    if (!product || product.status !== "published") {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Product not found", status: 404 } });
      return;
    }
    const fee = product.isFree ? 0 : parseFloat(product.price) * 0.15;
    const total = parseFloat(product.price);
    const reference = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const [order] = await db.insert(ordersTable).values({
      type: "product",
      itemId: product.id,
      itemTitle: product.title,
      buyerId: req.userId!,
      sellerId: product.creatorId,
      amount: String(total),
      fee: String(fee),
      total: String(total),
      reference,
      status: product.isFree ? "completed" : "waiting_for_payment",
    }).returning();

    if (product.isFree) {
      await db.update(productsTable).set({ salesCount: sql`sales_count + 1` }).where(eq(productsTable.id, product.id));
    }

    res.status(201).json(order);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /products/:productId/review
router.post("/products/:productId/review", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "Rating 1-5 required", status: 400 } });
      return;
    }
    const existing = await db.query.reviewsTable.findFirst({
      where: and(eq(reviewsTable.productId, String(req.params.productId)), eq(reviewsTable.userId, req.userId!)),
    });
    if (existing) {
      res.status(409).json({ error: { code: "ALREADY_REVIEWED", message: "Already reviewed", status: 409 } });
      return;
    }
    const [review] = await db.insert(reviewsTable).values({
      productId: String(req.params.productId),
      userId: req.userId!,
      rating,
      comment,
    }).returning();
    // Update avg rating
    const ratings = await db.query.reviewsTable.findMany({ where: eq(reviewsTable.productId, String(req.params.productId)) });
    const avg = ratings.reduce((s, r) => s + r.rating, 0) / ratings.length;
    await db.update(productsTable).set({ avgRating: String(avg.toFixed(2)), reviewCount: ratings.length }).where(eq(productsTable.id, String(req.params.productId)));
    res.status(201).json(review);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /categories
router.get("/categories", async (_req, res) => {
  try {
    const cats = await db.query.categoriesTable.findMany({ orderBy: asc(categoriesTable.name) });
    if (cats.length === 0) {
      // Return defaults
      res.json([
        { slug: "design", name: "Design", icon: "Palette", productCount: 0 },
        { slug: "photography", name: "Photography", icon: "Camera", productCount: 0 },
        { slug: "music", name: "Music", icon: "Music", productCount: 0 },
        { slug: "writing", name: "Writing", icon: "PenLine", productCount: 0 },
        { slug: "video", name: "Video", icon: "Video", productCount: 0 },
        { slug: "software", name: "Software", icon: "Code", productCount: 0 },
        { slug: "courses", name: "Courses", icon: "BookOpen", productCount: 0 },
        { slug: "other", name: "Other", icon: "Package", productCount: 0 },
      ]);
      return;
    }
    res.json(cats);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /categories/:slug/products
router.get("/categories/:slug/products", optionalAuth, async (_req, res) => {
  try {
    const products = await db.query.productsTable.findMany({
      where: and(eq(productsTable.status, "published"), eq(productsTable.category, String(_req.params.slug))),
      orderBy: desc(productsTable.salesCount),
      limit: 50,
    });
    const creatorIds = [...new Set(products.map((p) => p.creatorId))];
    const creators = creatorIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) }) : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));
    res.json(products.map((p) => toProductCard(p, cMap[p.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function toProductDetail(p: any, creator: any, reviews: any[]) {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    thumbnailUrl: p.thumbnailUrl,
    fileUrl: p.fileUrl,
    price: parseFloat(p.price),
    isFree: p.isFree,
    category: p.category,
    tags: p.tags,
    status: p.status,
    avgRating: parseFloat(p.avgRating || "0"),
    reviewCount: p.reviewCount,
    salesCount: p.salesCount,
    viewCount: p.viewCount,
    isStaffPick: p.isStaffPick,
    creatorId: p.creatorId,
    creatorName: creator?.displayName || creator?.username || "",
    creatorAvatarUrl: creator?.avatarUrl || null,
    creatorVerified: creator?.isVerified || false,
    reviews: reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, userId: r.userId, createdAt: r.createdAt })),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export default router;
