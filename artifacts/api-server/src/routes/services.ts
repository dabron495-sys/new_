import { Router } from "express";
import { db } from "@workspace/db";
import { servicesTable, serviceRequestsTable, usersTable } from "@workspace/db/schema";
import { eq, and, desc, inArray } from "drizzle-orm";
import { requireAuth, requireCreator, optionalAuth, type AuthRequest } from "../lib/auth";

const router = Router();

function toServiceCard(s: any, creator: any) {
  return {
    id: s.id,
    title: s.title,
    thumbnailUrl: s.thumbnailUrl,
    price: parseFloat(s.price),
    deliveryDays: s.deliveryDays,
    avgRating: parseFloat(s.avgRating || "0"),
    reviewCount: s.reviewCount,
    category: s.category,
    creatorId: s.creatorId,
    creatorName: creator?.displayName || creator?.username || "",
    creatorAvatarUrl: creator?.avatarUrl || null,
    creatorVerified: creator?.isVerified || false,
  };
}

function toServiceDetail(s: any, creator: any) {
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    requirements: s.requirements,
    thumbnailUrl: s.thumbnailUrl,
    price: parseFloat(s.price),
    deliveryDays: s.deliveryDays,
    category: s.category,
    status: s.status,
    avgRating: parseFloat(s.avgRating || "0"),
    reviewCount: s.reviewCount,
    creatorId: s.creatorId,
    creatorName: creator?.displayName || creator?.username || "",
    creatorAvatarUrl: creator?.avatarUrl || null,
    creatorVerified: creator?.isVerified || false,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

// GET /services
router.get("/services", optionalAuth, async (_req, res) => {
  try {
    const { category, sort, page = "1", limit = "20" } = _req.query as any;
    const conditions: any[] = [eq(servicesTable.status, "published")];
    if (category) conditions.push(eq(servicesTable.category, category));

    const services = await db.query.servicesTable.findMany({
      where: and(...conditions),
      orderBy: desc(servicesTable.createdAt),
      limit: Math.min(parseInt(limit) || 20, 100),
      offset: ((parseInt(page) || 1) - 1) * (parseInt(limit) || 20),
    });
    const creatorIds = [...new Set(services.map((s) => s.creatorId))];
    const creators = creatorIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, creatorIds) }) : [];
    const cMap = Object.fromEntries(creators.map((c) => [c.id, c]));
    res.json(services.map((s) => toServiceCard(s, cMap[s.creatorId])));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /services
router.post("/services", requireCreator, async (req: AuthRequest, res) => {
  try {
    const { title, description, category, price, deliveryDays, requirements, thumbnailUrl } = req.body;
    if (!title || !description || !category || !price) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "title, description, category, price required", status: 400 } });
      return;
    }
    const [service] = await db.insert(servicesTable).values({
      title, description, category,
      price: String(price),
      deliveryDays: deliveryDays || 3,
      requirements: requirements || "",
      thumbnailUrl,
      creatorId: req.userId!,
    }).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.status(201).json(toServiceDetail(service, creator));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /services/my
router.get("/services/my", requireCreator, async (req: AuthRequest, res) => {
  try {
    const services = await db.query.servicesTable.findMany({
      where: eq(servicesTable.creatorId, req.userId!),
      orderBy: desc(servicesTable.createdAt),
    });
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.json(services.map((s) => toServiceDetail(s, creator)));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /services/requests
router.get("/services/requests", requireAuth, async (req: AuthRequest, res) => {
  try {
    const requests = await db.query.serviceRequestsTable.findMany({
      where: eq(serviceRequestsTable.creatorId, req.userId!),
      orderBy: desc(serviceRequestsTable.createdAt),
    });
    res.json(requests.map(toServiceRequest));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /services/:serviceId
router.get("/services/:serviceId", optionalAuth, async (req, res) => {
  try {
    const service = await db.query.servicesTable.findFirst({ where: eq(servicesTable.id, String(req.params.serviceId)) });
    if (!service) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Service not found", status: 404 } });
      return;
    }
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, service.creatorId) });
    res.json(toServiceDetail(service, creator));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// PATCH /services/:serviceId
router.patch("/services/:serviceId", requireCreator, async (req: AuthRequest, res) => {
  try {
    const service = await db.query.servicesTable.findFirst({ where: eq(servicesTable.id, String(req.params.serviceId)) });
    if (!service || service.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your service", status: 403 } });
      return;
    }
    const { title, description, price, deliveryDays, requirements, status, thumbnailUrl } = req.body;
    const [updated] = await db.update(servicesTable).set({
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price: String(price) }),
      ...(deliveryDays !== undefined && { deliveryDays }),
      ...(requirements !== undefined && { requirements }),
      ...(status !== undefined && { status }),
      ...(thumbnailUrl !== undefined && { thumbnailUrl }),
      updatedAt: new Date(),
    }).where(eq(servicesTable.id, service.id)).returning();
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, req.userId!) });
    res.json(toServiceDetail(updated, creator));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /services/:serviceId/request
router.post("/services/:serviceId/request", requireAuth, async (req: AuthRequest, res) => {
  try {
    const service = await db.query.servicesTable.findFirst({ where: eq(servicesTable.id, String(req.params.serviceId)) });
    if (!service || service.status !== "published") {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Service not found", status: 404 } });
      return;
    }
    const { brief, referenceUrls } = req.body;
    if (!brief) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "brief required", status: 400 } });
      return;
    }
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + (service.deliveryDays || 3));
    const [request] = await db.insert(serviceRequestsTable).values({
      serviceId: service.id,
      buyerId: req.userId!,
      creatorId: service.creatorId,
      brief,
      referenceUrls: referenceUrls || [],
      price: service.price,
      deliveryDeadline: deadline,
    }).returning();
    res.status(201).json(toServiceRequest(request));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /services/requests/:requestId/accept
router.post("/services/requests/:requestId/accept", requireCreator, async (req: AuthRequest, res) => {
  try {
    const request = await db.query.serviceRequestsTable.findFirst({ where: eq(serviceRequestsTable.id, String(req.params.requestId)) });
    if (!request || request.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your request", status: 403 } });
      return;
    }
    const [updated] = await db.update(serviceRequestsTable).set({ status: "in_progress", updatedAt: new Date() })
      .where(eq(serviceRequestsTable.id, request.id)).returning();
    res.json(toServiceRequest(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /services/requests/:requestId/decline
router.post("/services/requests/:requestId/decline", requireCreator, async (req: AuthRequest, res) => {
  try {
    const request = await db.query.serviceRequestsTable.findFirst({ where: eq(serviceRequestsTable.id, String(req.params.requestId)) });
    if (!request || request.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your request", status: 403 } });
      return;
    }
    const [updated] = await db.update(serviceRequestsTable).set({ status: "declined", updatedAt: new Date() })
      .where(eq(serviceRequestsTable.id, request.id)).returning();
    res.json(toServiceRequest(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /services/requests/:requestId/deliver
router.post("/services/requests/:requestId/deliver", requireCreator, async (req: AuthRequest, res) => {
  try {
    const request = await db.query.serviceRequestsTable.findFirst({ where: eq(serviceRequestsTable.id, String(req.params.requestId)) });
    if (!request || request.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your request", status: 403 } });
      return;
    }
    const [updated] = await db.update(serviceRequestsTable).set({ status: "delivered", updatedAt: new Date() })
      .where(eq(serviceRequestsTable.id, request.id)).returning();
    res.json(toServiceRequest(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /services/requests/:requestId/complete
router.post("/services/requests/:requestId/complete", requireAuth, async (req: AuthRequest, res) => {
  try {
    const request = await db.query.serviceRequestsTable.findFirst({ where: eq(serviceRequestsTable.id, String(req.params.requestId)) });
    if (!request || request.buyerId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your request", status: 403 } });
      return;
    }
    const [updated] = await db.update(serviceRequestsTable).set({ status: "completed", updatedAt: new Date() })
      .where(eq(serviceRequestsTable.id, request.id)).returning();
    res.json(toServiceRequest(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function toServiceRequest(r: any) {
  return {
    id: r.id,
    serviceId: r.serviceId,
    serviceTitle: r.serviceTitle || "",
    buyerId: r.buyerId,
    buyerName: "",
    creatorId: r.creatorId,
    creatorName: "",
    brief: r.brief,
    referenceUrls: r.referenceUrls || [],
    price: parseFloat(r.price),
    status: r.status,
    deliveryDeadline: r.deliveryDeadline,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export default router;
