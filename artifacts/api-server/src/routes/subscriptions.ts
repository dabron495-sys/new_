import { Router } from "express";
import { db } from "@workspace/db";
import { subscriptionSettingsTable, subscriptionsTable, ordersTable, usersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireCreator, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /subscriptions/settings
router.get("/subscriptions/settings", requireCreator, async (req: AuthRequest, res) => {
  try {
    let settings = await db.query.subscriptionSettingsTable.findFirst({
      where: eq(subscriptionSettingsTable.creatorId, req.userId!),
    });
    if (!settings) {
      const [created] = await db.insert(subscriptionSettingsTable).values({ creatorId: req.userId! }).returning();
      settings = created;
    }
    res.json(toSettings(settings));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// PUT /subscriptions/settings
router.put("/subscriptions/settings", requireCreator, async (req: AuthRequest, res) => {
  try {
    const { isEnabled, monthlyPrice, welcomeMessage, description } = req.body;
    const existing = await db.query.subscriptionSettingsTable.findFirst({ where: eq(subscriptionSettingsTable.creatorId, req.userId!) });
    if (!existing) {
      const [created] = await db.insert(subscriptionSettingsTable).values({
        creatorId: req.userId!,
        ...(isEnabled !== undefined && { isEnabled }),
        ...(monthlyPrice !== undefined && { monthlyPrice: String(monthlyPrice) }),
        ...(welcomeMessage !== undefined && { welcomeMessage }),
        ...(description !== undefined && { description }),
      }).returning();
      res.json(toSettings(created));
      return;
    }
    const [updated] = await db.update(subscriptionSettingsTable).set({
      ...(isEnabled !== undefined && { isEnabled }),
      ...(monthlyPrice !== undefined && { monthlyPrice: String(monthlyPrice) }),
      ...(welcomeMessage !== undefined && { welcomeMessage }),
      ...(description !== undefined && { description }),
      updatedAt: new Date(),
    }).where(eq(subscriptionSettingsTable.creatorId, req.userId!)).returning();
    res.json(toSettings(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /subscriptions/:creatorId/subscribe
router.post("/subscriptions/:creatorId/subscribe", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { creatorId } = req.params as { creatorId: string };
    const settings = await db.query.subscriptionSettingsTable.findFirst({ where: eq(subscriptionSettingsTable.creatorId, creatorId) });
    if (!settings || !settings.isEnabled) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Creator subscriptions not enabled", status: 404 } });
      return;
    }
    const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, creatorId) });
    const reference = `SUB-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const price = parseFloat(settings.monthlyPrice || "100");
    const [order] = await db.insert(ordersTable).values({
      type: "subscription",
      itemId: creatorId,
      itemTitle: `Subscription to ${creator?.displayName || creator?.username}`,
      buyerId: req.userId!,
      sellerId: creatorId,
      amount: String(price),
      fee: String(price * 0.15),
      total: String(price),
      reference,
      status: "waiting_for_payment",
    }).returning();
    res.status(201).json(order);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /subscriptions/my
router.get("/subscriptions/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    const subs = await db.query.subscriptionsTable.findMany({
      where: and(eq(subscriptionsTable.subscriberId, req.userId!), eq(subscriptionsTable.status, "active")),
    });
    res.json(subs.map(toSubscription));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /subscriptions/:subscriptionId/cancel
router.post("/subscriptions/:subscriptionId/cancel", requireAuth, async (req: AuthRequest, res) => {
  try {
    const sub = await db.query.subscriptionsTable.findFirst({ where: eq(subscriptionsTable.id, String(req.params.subscriptionId)) });
    if (!sub || sub.subscriberId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Not your subscription", status: 403 } });
      return;
    }
    const [updated] = await db.update(subscriptionsTable).set({ status: "cancelled", cancelledAt: new Date() })
      .where(eq(subscriptionsTable.id, sub.id)).returning();
    res.json(toSubscription(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function toSettings(s: any) {
  return {
    isEnabled: s.isEnabled,
    monthlyPrice: parseFloat(s.monthlyPrice || "100"),
    welcomeMessage: s.welcomeMessage,
    description: s.description,
    subscriberCount: parseInt(s.subscriberCount || "0"),
  };
}

function toSubscription(s: any) {
  return {
    id: s.id,
    subscriberId: s.subscriberId,
    creatorId: s.creatorId,
    price: parseFloat(s.price),
    status: s.status,
    currentPeriodStart: s.currentPeriodStart,
    currentPeriodEnd: s.currentPeriodEnd,
    cancelledAt: s.cancelledAt,
    createdAt: s.createdAt,
  };
}

export default router;
