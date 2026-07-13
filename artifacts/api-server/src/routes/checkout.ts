import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  servicesTable,
  ordersTable,
  couponsTable,
  couponRedemptionsTable,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { generatePaymentRef, PLATFORM_TELEBIRR, PLATFORM_CBE } from "../lib/helpers";

const router = Router();
const BUYER_FEE_RATE = 0.075;

function applyDiscount(total: number, coupon: typeof couponsTable.$inferSelect): number {
  if (coupon.discountType === "percentage") {
    return Math.max(0, total - (total * parseFloat(coupon.discountValue)) / 100);
  }
  return Math.max(0, total - parseFloat(coupon.discountValue));
}

// POST /checkout/product/:id — initiate product purchase
router.post("/checkout/product/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const product = await db.query.productsTable.findFirst({
      where: and(eq(productsTable.id, String(req.params.id)), eq(productsTable.status, "published")),
    });
    if (!product) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Product not found or unavailable", status: 404 } });
      return;
    }
    if (product.creatorId === req.userId) {
      res.status(400).json({ error: { code: "OWN_PRODUCT", message: "You cannot purchase your own product", status: 400 } });
      return;
    }
    const existing = await db.query.ordersTable.findFirst({
      where: and(
        eq(ordersTable.buyerId, req.userId!),
        eq(ordersTable.itemId, product.id),
        eq(ordersTable.type, "product"),
        eq(ordersTable.status, "completed"),
      ),
    });
    if (existing) {
      res.status(400).json({ error: { code: "ALREADY_PURCHASED", message: "You already own this product", status: 400 } });
      return;
    }
    const amount = parseFloat(product.price);
    const fee = product.isFree ? 0 : Math.round(amount * BUYER_FEE_RATE * 100) / 100;
    const total = product.isFree ? 0 : amount + fee;
    const reference = generatePaymentRef();
    const [order] = await db.insert(ordersTable).values({
      type: "product",
      itemId: product.id,
      itemTitle: product.title,
      buyerId: req.userId!,
      sellerId: product.creatorId,
      amount: String(amount),
      fee: String(fee),
      total: String(total),
      reference,
      status: product.isFree ? "completed" : "waiting_for_payment",
      telebirrPhone: PLATFORM_TELEBIRR,
      cbeAccount: PLATFORM_CBE,
    }).returning();
    res.status(201).json({
      orderId: order.id,
      reference: order.reference,
      amount,
      fee,
      total,
      telebirrPhone: order.telebirrPhone,
      cbeAccount: order.cbeAccount,
      isFree: product.isFree,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /checkout/service/:id — initiate service purchase
router.post("/checkout/service/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const service = await db.query.servicesTable.findFirst({
      where: and(eq(servicesTable.id, String(req.params.id)), eq(servicesTable.status, "published")),
    });
    if (!service) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Service not found or unavailable", status: 404 } });
      return;
    }
    if (service.creatorId === req.userId) {
      res.status(400).json({ error: { code: "OWN_SERVICE", message: "You cannot purchase your own service", status: 400 } });
      return;
    }
    const { brief } = req.body as { brief?: string };
    if (!brief || brief.trim().length < 10) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "A brief of at least 10 characters is required", status: 400 } });
      return;
    }
    const amount = parseFloat(service.price);
    const fee = Math.round(amount * BUYER_FEE_RATE * 100) / 100;
    const total = amount + fee;
    const reference = generatePaymentRef();
    const [order] = await db.insert(ordersTable).values({
      type: "service",
      itemId: service.id,
      itemTitle: service.title,
      buyerId: req.userId!,
      sellerId: service.creatorId,
      amount: String(amount),
      fee: String(fee),
      total: String(total),
      reference,
      status: "waiting_for_payment",
      telebirrPhone: PLATFORM_TELEBIRR,
      cbeAccount: PLATFORM_CBE,
    }).returning();
    res.status(201).json({
      orderId: order.id,
      reference: order.reference,
      amount,
      fee,
      total,
      telebirrPhone: order.telebirrPhone,
      cbeAccount: order.cbeAccount,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /checkout/:orderId/apply-coupon
router.post("/checkout/:orderId/apply-coupon", requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await db.query.ordersTable.findFirst({
      where: and(eq(ordersTable.id, String(req.params.orderId)), eq(ordersTable.buyerId, req.userId!)),
    });
    if (!order) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    if (!["initiated", "waiting_for_payment"].includes(order.status)) {
      res.status(400).json({ error: { code: "INVALID_STATE", message: "Coupon can only be applied to pending orders", status: 400 } });
      return;
    }
    const { code } = req.body as { code?: string };
    if (!code) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "Coupon code required", status: 400 } });
      return;
    }
    const coupon = await db.query.couponsTable.findFirst({ where: eq(couponsTable.code, code.toUpperCase()) });
    if (!coupon) {
      res.status(404).json({ error: { code: "INVALID_COUPON", message: "Invalid or expired coupon code", status: 404 } });
      return;
    }
    const now = new Date();
    if (coupon.expiresAt && coupon.expiresAt < now) {
      res.status(400).json({ error: { code: "COUPON_EXPIRED", message: "This coupon has expired", status: 400 } });
      return;
    }
    if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
      res.status(400).json({ error: { code: "COUPON_EXHAUSTED", message: "This coupon has reached its usage limit", status: 400 } });
      return;
    }
    // Check per-user usage
    const userRedemptions = await db.query.couponRedemptionsTable.findMany({
      where: and(eq(couponRedemptionsTable.couponId, coupon.id), eq(couponRedemptionsTable.userId, req.userId!)),
    });
    if (userRedemptions.length >= coupon.perUserLimit) {
      res.status(400).json({ error: { code: "COUPON_LIMIT_REACHED", message: "You have already used this coupon", status: 400 } });
      return;
    }
    const originalTotal = parseFloat(order.total);
    if (coupon.minimumPurchase && originalTotal < parseFloat(coupon.minimumPurchase)) {
      res.status(400).json({
        error: {
          code: "MINIMUM_NOT_MET",
          message: `Minimum purchase of ${coupon.minimumPurchase} ETB required for this coupon`,
          status: 400,
        },
      });
      return;
    }
    const newTotal = applyDiscount(originalTotal, coupon);
    const discountAmount = originalTotal - newTotal;
    // Record redemption and update order total
    await Promise.all([
      db.insert(couponRedemptionsTable).values({
        couponId: coupon.id,
        userId: req.userId!,
        orderId: order.id,
        discountAmount: String(discountAmount),
      }),
      db.update(couponsTable).set({ usageCount: sql`usage_count + 1` }).where(eq(couponsTable.id, coupon.id)),
      db.update(ordersTable).set({ total: String(newTotal) }).where(eq(ordersTable.id, order.id)),
    ]);
    res.json({
      discountAmount,
      newTotal,
      savings: discountAmount,
      message: `Coupon applied! You save ${discountAmount.toFixed(2)} ETB. New total: ${newTotal.toFixed(2)} ETB`,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /checkout/:orderId/status
router.get("/checkout/:orderId/status", requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await db.query.ordersTable.findFirst({
      where: and(eq(ordersTable.id, String(req.params.orderId)), eq(ordersTable.buyerId, req.userId!)),
    });
    if (!order) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    res.json({
      orderId: order.id,
      status: order.status,
      reference: order.reference,
      amount: parseFloat(order.amount),
      fee: parseFloat(order.fee),
      total: parseFloat(order.total),
      createdAt: order.createdAt,
      completedAt: order.completedAt,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

export default router;
