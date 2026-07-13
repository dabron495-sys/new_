import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, productsTable, walletsTable, walletTransactionsTable, subscriptionsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /orders
router.get("/orders", requireAuth, async (req: AuthRequest, res) => {
  try {
    const orders = await db.query.ordersTable.findMany({
      where: eq(ordersTable.buyerId, req.userId!),
      orderBy: desc(ordersTable.createdAt),
      limit: 50,
    });
    res.json(orders.map(toOrder));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /orders/:orderId
router.get("/orders/:orderId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, String(req.params.orderId)) });
    if (!order || order.buyerId !== req.userId) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    res.json(toOrder(order));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /orders/:orderId/cancel
router.post("/orders/:orderId/cancel", requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, String(req.params.orderId)) });
    if (!order || order.buyerId !== req.userId) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    if (!["initiated", "waiting_for_payment", "payment_sent"].includes(order.status)) {
      res.status(400).json({ error: { code: "CANNOT_CANCEL", message: "Order cannot be cancelled at this stage", status: 400 } });
      return;
    }
    const [updated] = await db.update(ordersTable).set({ status: "cancelled" }).where(eq(ordersTable.id, order.id)).returning();
    res.json(toOrder(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /orders/:orderId/submit-proof
router.post("/orders/:orderId/submit-proof", requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, String(req.params.orderId)) });
    if (!order || order.buyerId !== req.userId) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    const { proofScreenshotUrl, transactionId } = req.body;
    if (!proofScreenshotUrl) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "proofScreenshotUrl required", status: 400 } });
      return;
    }
    const [updated] = await db.update(ordersTable).set({
      proofScreenshotUrl,
      transactionId,
      status: "awaiting_approval",
    }).where(eq(ordersTable.id, order.id)).returning();
    res.json(toOrder(updated));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /payments/forward-sms — bot forwards bank SMS for matching
router.post("/payments/forward-sms", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { smsText, orderId } = req.body;
    if (!smsText) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "smsText required", status: 400 } });
      return;
    }
    // Simple SMS parsing: extract transaction ID and amount
    const txIdMatch = smsText.match(/[A-Z0-9]{8,}/);
    const amountMatch = smsText.match(/(\d[\d,]+\.?\d*)\s*ETB/i);
    const txId = txIdMatch?.[0];
    const smsAmount = amountMatch ? amountMatch[1].replace(",", "") : null;

    if (orderId) {
      const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
      if (order) {
        const orderAmount = parseFloat(order.amount);
        const parsedSmsAmount = smsAmount ? parseFloat(smsAmount) : null;
        const amountMatch2 = parsedSmsAmount !== null && Math.abs(parsedSmsAmount - orderAmount) < 1;
        await db.update(ordersTable).set({
          smsTransactionId: txId,
          smsAmount: smsAmount,
          matchScore: amountMatch2 ? 100 : 50,
          status: "matching",
        }).where(eq(ordersTable.id, order.id));
      }
    }
    res.json({ message: "SMS processed", transactionId: txId, amount: smsAmount });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /library — buyer's purchased products
router.get("/library", requireAuth, async (req: AuthRequest, res) => {
  try {
    const orders = await db.query.ordersTable.findMany({
      where: and(eq(ordersTable.buyerId, req.userId!), eq(ordersTable.status, "completed"), eq(ordersTable.type, "product")),
    });
    const productIds = orders.map((o) => o.itemId);
    if (productIds.length === 0) { res.json([]); return; }
    const products = await db.query.productsTable.findMany();
    const pMap = Object.fromEntries(products.map((p) => [p.id, p]));
    res.json(orders.map((o) => ({
      orderId: o.id,
      productId: o.itemId,
      title: o.itemTitle,
      fileUrl: pMap[o.itemId]?.fileUrl || null,
      purchasedAt: o.completedAt || o.createdAt,
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function toOrder(o: any) {
  return {
    id: o.id,
    type: o.type,
    itemId: o.itemId,
    itemTitle: o.itemTitle,
    buyerId: o.buyerId,
    sellerId: o.sellerId,
    amount: parseFloat(o.amount),
    fee: parseFloat(o.fee || "0"),
    total: parseFloat(o.total),
    reference: o.reference,
    status: o.status,
    telebirrPhone: o.telebirrPhone,
    cbeAccount: o.cbeAccount,
    proofScreenshotUrl: o.proofScreenshotUrl,
    transactionId: o.transactionId,
    matchScore: o.matchScore,
    adminNote: o.adminNote,
    createdAt: o.createdAt,
    completedAt: o.completedAt,
  };
}

export default router;
