import { Router } from "express";
import { db } from "@workspace/db";
import { disputesTable, appealsTable, ordersTable, auditLogsTable } from "@workspace/db/schema";
import { eq, and, desc, or } from "drizzle-orm";
import { requireAuth, requireAdmin, type AuthRequest } from "../lib/auth";

const router = Router();

// POST /disputes — open a dispute
router.post("/disputes", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { orderId, category, description, evidence } = req.body as {
      orderId?: string;
      category?: string;
      description?: string;
      evidence?: string[];
    };
    if (!orderId || !category || !description) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "orderId, category, and description are required", status: 400 } });
      return;
    }
    const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
    if (!order || order.buyerId !== req.userId) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    if (order.status !== "completed") {
      res.status(400).json({ error: { code: "INVALID_STATE", message: "Disputes can only be opened for completed orders", status: 400 } });
      return;
    }
    if (!order.sellerId) {
      res.status(400).json({ error: { code: "NO_SELLER", message: "Order has no associated seller", status: 400 } });
      return;
    }
    const [dispute] = await db.insert(disputesTable).values({
      buyerId: req.userId!,
      creatorId: order.sellerId,
      orderId,
      category: category as any,
      description,
      evidence: evidence ?? [],
    }).returning();
    res.status(201).json(dispute);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /disputes/:id
router.get("/disputes/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, String(req.params.id)) });
    if (!dispute) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Dispute not found", status: 404 } });
      return;
    }
    if (dispute.buyerId !== req.userId && dispute.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Access denied", status: 403 } });
      return;
    }
    res.json(dispute);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /disputes/:id/respond — creator responds
router.post("/disputes/:id/respond", requireAuth, async (req: AuthRequest, res) => {
  try {
    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, String(req.params.id)) });
    if (!dispute) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Dispute not found", status: 404 } });
      return;
    }
    if (dispute.creatorId !== req.userId) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the creator can respond to this dispute", status: 403 } });
      return;
    }
    const { response, evidence } = req.body as { response?: string; evidence?: string[] };
    if (!response) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "Response text required", status: 400 } });
      return;
    }
    const [updated] = await db.update(disputesTable)
      .set({ creatorResponse: response, status: "creator_responded", updatedAt: new Date() })
      .where(eq(disputesTable.id, dispute.id))
      .returning();
    res.json(updated);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /disputes/:id/withdraw — buyer withdraws dispute
router.post("/disputes/:id/withdraw", requireAuth, async (req: AuthRequest, res) => {
  try {
    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, String(req.params.id)) });
    if (!dispute || dispute.buyerId !== req.userId) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Dispute not found", status: 404 } });
      return;
    }
    if (["resolved_buyer_wins", "resolved_creator_wins", "resolved_compromise", "withdrawn"].includes(dispute.status)) {
      res.status(400).json({ error: { code: "INVALID_STATE", message: "Dispute is already resolved", status: 400 } });
      return;
    }
    const [updated] = await db.update(disputesTable)
      .set({ status: "withdrawn", updatedAt: new Date() })
      .where(eq(disputesTable.id, dispute.id))
      .returning();
    res.json(updated);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// Admin: GET /admin/disputes
router.get("/admin/disputes", requireAdmin, async (_req, res) => {
  try {
    const disputes = await db.query.disputesTable.findMany({ orderBy: desc(disputesTable.createdAt), limit: 100 });
    res.json(disputes);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// Admin: POST /admin/disputes/:id/resolve
router.post("/admin/disputes/:id/resolve", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const dispute = await db.query.disputesTable.findFirst({ where: eq(disputesTable.id, String(req.params.id)) });
    if (!dispute) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Dispute not found", status: 404 } });
      return;
    }
    const { resolution, outcome } = req.body as { resolution?: string; outcome?: string };
    if (!resolution || !outcome) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "resolution and outcome are required", status: 400 } });
      return;
    }
    const validOutcomes = ["resolved_buyer_wins", "resolved_creator_wins", "resolved_compromise", "escalated"];
    if (!validOutcomes.includes(outcome)) {
      res.status(400).json({ error: { code: "INVALID_OUTCOME", message: `outcome must be one of: ${validOutcomes.join(", ")}`, status: 400 } });
      return;
    }
    const [updated] = await db.update(disputesTable)
      .set({ resolution, status: outcome as any, resolvedBy: req.userId!, resolvedAt: new Date(), updatedAt: new Date() })
      .where(eq(disputesTable.id, dispute.id))
      .returning();
    await db.insert(auditLogsTable).values({ adminId: req.userId!, action: "resolve_dispute", targetType: "dispute", targetId: dispute.id, details: { outcome, resolution } });
    res.json(updated);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /appeals — submit an appeal
router.post("/appeals", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { decisionType, decisionReferenceId, reason, evidence } = req.body as {
      decisionType?: string;
      decisionReferenceId?: string;
      reason?: string;
      evidence?: string[];
    };
    if (!decisionType || !decisionReferenceId || !reason) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "decisionType, decisionReferenceId, and reason are required", status: 400 } });
      return;
    }
    const [appeal] = await db.insert(appealsTable).values({
      userId: req.userId!,
      decisionType: decisionType as any,
      decisionReferenceId,
      reason,
      evidence: evidence ?? [],
    }).returning();
    res.status(201).json(appeal);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /appeals/:id
router.get("/appeals/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const appeal = await db.query.appealsTable.findFirst({ where: eq(appealsTable.id, String(req.params.id)) });
    if (!appeal || appeal.userId !== req.userId) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Appeal not found", status: 404 } });
      return;
    }
    res.json(appeal);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// Admin: GET /admin/appeals
router.get("/admin/appeals", requireAdmin, async (_req, res) => {
  try {
    const appeals = await db.query.appealsTable.findMany({ orderBy: desc(appealsTable.createdAt), limit: 100 });
    res.json(appeals);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// Admin: POST /admin/appeals/:id/decide
router.post("/admin/appeals/:id/decide", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const appeal = await db.query.appealsTable.findFirst({ where: eq(appealsTable.id, String(req.params.id)) });
    if (!appeal) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Appeal not found", status: 404 } });
      return;
    }
    const { decision } = req.body as { decision?: "granted" | "denied" };
    if (!decision || !["granted", "denied"].includes(decision)) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "decision must be 'granted' or 'denied'", status: 400 } });
      return;
    }
    const [updated] = await db.update(appealsTable)
      .set({ status: decision, reviewedBy: req.userId!, reviewedAt: new Date() })
      .where(eq(appealsTable.id, appeal.id))
      .returning();
    await db.insert(auditLogsTable).values({ adminId: req.userId!, action: "decide_appeal", targetType: "appeal", targetId: appeal.id, details: { decision } });
    res.json(updated);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
