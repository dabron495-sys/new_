import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, usersTable, servicesTable } from "@workspace/db/schema";
import { eq, and, ilike, or, desc } from "drizzle-orm";
import { optionalAuth } from "../lib/auth";

const router = Router();

// GET /search
router.get("/search", optionalAuth, async (req, res) => {
  try {
    const { q, type = "all", category, sort, page = "1", limit = "20" } = req.query as any;
    if (!q) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "q (query) required", status: 400 } });
      return;
    }
    const limitNum = Math.min(parseInt(limit) || 20, 100);
    const results: any = { query: q, products: [], creators: [], services: [] };

    if (type === "all" || type === "products") {
      const conditions: any[] = [eq(productsTable.status, "published"), ilike(productsTable.title, `%${q}%`)];
      if (category) conditions.push(eq(productsTable.category, category));
      const products = await db.query.productsTable.findMany({
        where: and(...conditions),
        orderBy: desc(productsTable.salesCount),
        limit: limitNum,
      });
      results.products = products.map((p) => ({
        id: p.id, title: p.title, price: parseFloat(p.price), isFree: p.isFree,
        thumbnailUrl: p.thumbnailUrl, category: p.category,
        avgRating: parseFloat(p.avgRating || "0"), creatorId: p.creatorId,
      }));
    }

    if (type === "all" || type === "creators") {
      const creators = await db.query.usersTable.findMany({
        where: and(
          or(eq(usersTable.role, "creator"), eq(usersTable.role, "admin")),
          or(ilike(usersTable.displayName, `%${q}%`), ilike(usersTable.username, `%${q}%`)),
        ),
        orderBy: desc(usersTable.followerCount),
        limit: limitNum,
      });
      results.creators = creators.map((c) => ({
        id: c.id, username: c.username, displayName: c.displayName,
        avatarUrl: c.avatarUrl, isVerified: c.isVerified, followerCount: c.followerCount,
      }));
    }

    if (type === "all" || type === "services") {
      const conditions: any[] = [eq(servicesTable.status, "published"), ilike(servicesTable.title, `%${q}%`)];
      const services = await db.query.servicesTable.findMany({
        where: and(...conditions),
        orderBy: desc(servicesTable.avgRating),
        limit: limitNum,
      });
      results.services = services.map((s) => ({
        id: s.id, title: s.title, price: parseFloat(s.price),
        deliveryDays: s.deliveryDays, category: s.category,
        avgRating: parseFloat(s.avgRating || "0"), creatorId: s.creatorId,
      }));
    }

    res.json(results);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
