import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  ordersTable,
  withdrawalsTable,
  walletsTable,
  walletTransactionsTable,
  verificationApplicationsTable,
  reportsTable,
  productsTable,
  postsTable,
  auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, and, sql, ilike, inArray } from "drizzle-orm";
import { requireAdmin, type AuthRequest } from "../lib/auth";

const router = Router();

// Block admins from the buyer/creator routes (handled by middleware in ./index.ts)

/** Record an admin action to the audit log. Never throws — logging failures must not break the request. */
async function logAudit(adminId: string, action: string, targetType?: string, targetId?: string, details?: Record<string, unknown>) {
  try {
    await db.insert(auditLogsTable).values({ adminId, action, targetType, targetId, details: details ?? null });
  } catch (err) {
    console.error("Failed to write audit log", err);
  }
}

// GET /admin/audit-log
router.get("/admin/audit-log", requireAdmin, async (_req, res) => {
  try {
    const logs = await db.query.auditLogsTable.findMany({
      orderBy: desc(auditLogsTable.createdAt),
      limit: 100,
    });
    const adminIds = [...new Set(logs.map((l) => l.adminId))];
    const admins = adminIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, adminIds) }) : [];
    const aMap = Object.fromEntries(admins.map((a) => [a.id, a]));
    res.json(logs.map((l) => ({ ...l, admin: aMap[l.adminId] ? { id: aMap[l.adminId].id, displayName: aMap[l.adminId].displayName, username: aMap[l.adminId].username } : null })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /admin/stats
router.get("/admin/stats", requireAdmin, async (_req, res) => {
  try {
    const [totalUsers, totalCreators, verifiedCreators, totalProducts, orders, pendingVerifications, pendingPayments, pendingWithdrawals, pendingModerations] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(usersTable),
      db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.role, "creator")),
      db.select({ count: sql<number>`count(*)` }).from(usersTable).where(and(eq(usersTable.role, "creator"), eq(usersTable.isVerified, true))),
      db.select({ count: sql<number>`count(*)` }).from(productsTable),
      db.select({ count: sql<number>`count(*)`, total: sql<string>`COALESCE(sum(amount), 0)` }).from(ordersTable).where(eq(ordersTable.status, "completed")),
      db.select({ count: sql<number>`count(*)` }).from(verificationApplicationsTable).where(eq(verificationApplicationsTable.status, "pending")),
      db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.status, "awaiting_approval")),
      db.select({ count: sql<number>`count(*)` }).from(withdrawalsTable).where(eq(withdrawalsTable.status, "pending")),
      db.select({ count: sql<number>`count(*)` }).from(reportsTable).where(eq(reportsTable.status, "pending")),
    ]);
    const gmv = parseFloat(orders[0]?.total || "0");
    res.json({
      totalUsers: Number(totalUsers[0]?.count || 0),
      totalCreators: Number(totalCreators[0]?.count || 0),
      verifiedCreators: Number(verifiedCreators[0]?.count || 0),
      totalProducts: Number(totalProducts[0]?.count || 0),
      totalTransactions: Number(orders[0]?.count || 0),
      totalGmv: gmv,
      totalRevenue: gmv * 0.15,
      pendingVerifications: Number(pendingVerifications[0]?.count || 0),
      pendingPayments: Number(pendingPayments[0]?.count || 0),
      pendingWithdrawals: Number(pendingWithdrawals[0]?.count || 0),
      pendingModerations: Number(pendingModerations[0]?.count || 0),
      activeStreams: 0,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /admin/users
router.get("/admin/users", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { role, status, search, page = "1" } = req.query as any;
    const conditions: any[] = [];
    if (role) conditions.push(eq(usersTable.role, role));
    if (status === "active") conditions.push(eq(usersTable.isActive, true));
    if (status === "suspended") conditions.push(eq(usersTable.isActive, false));
    if (search) conditions.push(ilike(usersTable.displayName, `%${search}%`));

    const pageNum = parseInt(page) || 1;
    const limitNum = 20;
    const [users, countResult] = await Promise.all([
      db.query.usersTable.findMany({
        where: conditions.length ? and(...conditions) : undefined,
        orderBy: desc(usersTable.createdAt),
        limit: limitNum,
        offset: (pageNum - 1) * limitNum,
      }),
      db.select({ count: sql<number>`count(*)` }).from(usersTable).where(conditions.length ? and(...conditions) : undefined),
    ]);
    res.json({
      items: users.map((u) => { const { refreshToken: _rt, ...safe } = u as any; return safe; }),
      total: Number(countResult[0]?.count || 0),
      page: pageNum,
      limit: limitNum,
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/users/:userId/ban
router.post("/admin/users/:userId/ban", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const userId = String(req.params.userId);
    await db.update(usersTable).set({ isActive: false, updatedAt: new Date() }).where(eq(usersTable.id, userId));
    await logAudit(req.userId!, "user.ban", "user", userId);
    res.json({ message: "User banned" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/users/:userId/unban
router.post("/admin/users/:userId/unban", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const userId = String(req.params.userId);
    await db.update(usersTable).set({ isActive: true, updatedAt: new Date() }).where(eq(usersTable.id, userId));
    await logAudit(req.userId!, "user.unban", "user", userId);
    res.json({ message: "User unbanned" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /admin/verification-queue
router.get("/admin/verification-queue", requireAdmin, async (_req, res) => {
  try {
    const apps = await db.query.verificationApplicationsTable.findMany({
      where: eq(verificationApplicationsTable.status, "pending"),
      orderBy: desc(verificationApplicationsTable.createdAt),
      limit: 50,
    });
    const userIds = apps.map((a) => a.userId);
    const users = userIds.length ? await db.query.usersTable.findMany({ where: inArray(usersTable.id, userIds) }) : [];
    const uMap = Object.fromEntries(users.map((u) => [u.id, u]));
    res.json(apps.map((a) => ({
      ...a,
      user: uMap[a.userId] ? { id: uMap[a.userId].id, username: uMap[a.userId].username, displayName: uMap[a.userId].displayName } : null,
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/verification/:applicationId/approve
router.post("/admin/verification/:applicationId/approve", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const app = await db.query.verificationApplicationsTable.findFirst({ where: eq(verificationApplicationsTable.id, String(req.params.applicationId)) });
    if (!app) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Application not found", status: 404 } });
      return;
    }
    await Promise.all([
      db.update(verificationApplicationsTable).set({ status: "approved", reviewedAt: new Date() }).where(eq(verificationApplicationsTable.id, app.id)),
      db.update(usersTable).set({ isVerified: true, role: "creator", updatedAt: new Date() }).where(eq(usersTable.id, app.userId)),
    ]);
    await logAudit(req.userId!, "verification.approve", "verification", app.id);
    res.json({ message: "Verification approved" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/verification/:applicationId/reject
router.post("/admin/verification/:applicationId/reject", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { reason } = req.body;
    const applicationId = String(req.params.applicationId);
    await db.update(verificationApplicationsTable).set({
      status: "rejected",
      rejectionReason: reason,
      reviewedAt: new Date(),
    }).where(eq(verificationApplicationsTable.id, applicationId));
    await logAudit(req.userId!, "verification.reject", "verification", applicationId, { reason });
    res.json({ message: "Verification rejected" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /admin/payments
router.get("/admin/payments", requireAdmin, async (_req, res) => {
  try {
    const orders = await db.query.ordersTable.findMany({
      where: eq(ordersTable.status, "awaiting_approval"),
      orderBy: desc(ordersTable.createdAt),
      limit: 50,
    });
    res.json(orders.map(toAdminPayment));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/payments/:orderId/approve
router.post("/admin/payments/:orderId/approve", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, String(req.params.orderId)) });
    if (!order) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found", status: 404 } });
      return;
    }
    await db.update(ordersTable).set({ status: "completed", completedAt: new Date() }).where(eq(ordersTable.id, order.id));
    await logAudit(req.userId!, "payment.approve", "order", order.id, { reference: order.reference, amount: order.amount });

    // Credit seller wallet if applicable
    if (order.sellerId) {
      const creatorEarning = parseFloat(order.amount) * 0.85;
      let wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, order.sellerId) });
      if (!wallet) {
        const [created] = await db.insert(walletsTable).values({ creatorId: order.sellerId }).returning();
        wallet = created;
      }
      const newBalance = parseFloat(wallet.availableBalance || "0") + creatorEarning;
      await db.update(walletsTable).set({
        availableBalance: String(newBalance),
        totalEarned: String(parseFloat(wallet.totalEarned || "0") + creatorEarning),
        updatedAt: new Date(),
      }).where(eq(walletsTable.id, wallet.id));
      await db.insert(walletTransactionsTable).values({
        walletId: wallet.id,
        type: order.type === "product" ? "product_sale" : order.type === "service" ? "service_sale" : "subscription_payment",
        direction: "credit",
        amount: String(creatorEarning),
        description: `Sale: ${order.itemTitle}`,
        referenceId: order.id,
        balanceAfter: String(newBalance),
      });
      // Update product sales count
      if (order.type === "product") {
        await db.update(productsTable).set({ salesCount: sql`sales_count + 1` }).where(eq(productsTable.id, order.itemId));
      }
    }
    res.json({ message: "Payment approved" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/payments/:orderId/reject
router.post("/admin/payments/:orderId/reject", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { reason } = req.body;
    const orderId = String(req.params.orderId);
    await db.update(ordersTable).set({ status: "rejected", adminNote: reason }).where(eq(ordersTable.id, orderId));
    await logAudit(req.userId!, "payment.reject", "order", orderId, { reason });
    res.json({ message: "Payment rejected" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /admin/withdrawals
router.get("/admin/withdrawals", requireAdmin, async (_req, res) => {
  try {
    const withdrawals = await db.query.withdrawalsTable.findMany({
      where: eq(withdrawalsTable.status, "pending"),
      orderBy: desc(withdrawalsTable.requestedAt),
      limit: 50,
    });
    res.json(withdrawals.map(toWithdrawal));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/withdrawals/:withdrawalId/approve
router.post("/admin/withdrawals/:withdrawalId/approve", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const withdrawalId = String(req.params.withdrawalId);
    await db.update(withdrawalsTable).set({ status: "approved", processedAt: new Date() }).where(eq(withdrawalsTable.id, withdrawalId));
    await logAudit(req.userId!, "withdrawal.approve", "withdrawal", withdrawalId);
    res.json({ message: "Withdrawal approved" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/withdrawals/:withdrawalId/complete
router.post("/admin/withdrawals/:withdrawalId/complete", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const w = await db.query.withdrawalsTable.findFirst({ where: eq(withdrawalsTable.id, String(req.params.withdrawalId)) });
    if (!w) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Withdrawal not found", status: 404 } }); return; }
    await db.update(withdrawalsTable).set({ status: "completed", processedAt: new Date() }).where(eq(withdrawalsTable.id, w.id));
    // Update wallet totalWithdrawn
    const wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, w.creatorId) });
    if (wallet) {
      await db.update(walletsTable).set({
        totalWithdrawn: String(parseFloat(wallet.totalWithdrawn || "0") + parseFloat(w.amount)),
        updatedAt: new Date(),
      }).where(eq(walletsTable.id, wallet.id));
    }
    await logAudit(req.userId!, "withdrawal.complete", "withdrawal", w.id, { amount: w.amount });
    res.json({ message: "Withdrawal completed" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/withdrawals/:withdrawalId/reject
router.post("/admin/withdrawals/:withdrawalId/reject", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { reason } = req.body;
    const w = await db.query.withdrawalsTable.findFirst({ where: eq(withdrawalsTable.id, String(req.params.withdrawalId)) });
    if (!w) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Withdrawal not found", status: 404 } }); return; }
    await db.update(withdrawalsTable).set({ status: "rejected", adminNote: reason, processedAt: new Date() }).where(eq(withdrawalsTable.id, w.id));
    // Refund to wallet
    const wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, w.creatorId) });
    if (wallet) {
      const newBalance = parseFloat(wallet.availableBalance || "0") + parseFloat(w.amount);
      await db.update(walletsTable).set({ availableBalance: String(newBalance), updatedAt: new Date() }).where(eq(walletsTable.id, wallet.id));
    }
    await logAudit(req.userId!, "withdrawal.reject", "withdrawal", w.id, { reason });
    res.json({ message: "Withdrawal rejected" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /admin/moderation-queue
router.get("/admin/moderation-queue", requireAdmin, async (_req, res) => {
  try {
    const reports = await db.query.reportsTable.findMany({
      where: eq(reportsTable.status, "pending"),
      orderBy: desc(reportsTable.createdAt),
      limit: 50,
    });
    res.json(reports);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/reports/:reportId/dismiss
router.post("/admin/reports/:reportId/dismiss", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const reportId = String(req.params.reportId);
    await db.update(reportsTable).set({ status: "dismissed" }).where(eq(reportsTable.id, reportId));
    await logAudit(req.userId!, "report.dismiss", "report", reportId);
    res.json({ message: "Report dismissed" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /admin/reports/:reportId/remove
router.post("/admin/reports/:reportId/remove", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const report = await db.query.reportsTable.findFirst({ where: eq(reportsTable.id, String(req.params.reportId)) });
    if (!report) { res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found", status: 404 } }); return; }
    await db.update(reportsTable).set({ status: "removed" }).where(eq(reportsTable.id, report.id));
    // Remove the content
    if (report.contentType === "post") {
      await db.delete(postsTable).where(eq(postsTable.id, report.contentId));
    } else if (report.contentType === "product") {
      await db.update(productsTable).set({ status: "suspended" }).where(eq(productsTable.id, report.contentId));
    }
    await logAudit(req.userId!, "report.remove", "report", report.id, { contentType: report.contentType, contentId: report.contentId });
    res.json({ message: "Content removed" });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /reports (user-facing report submission)
router.post("/reports", async (req: AuthRequest, res) => {
  try {
    const { contentType, contentId, reason, notes } = req.body;
    if (!contentType || !contentId || !reason) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "contentType, contentId, reason required", status: 400 } });
      return;
    }
    const reporterId = (req as any).userId || "anonymous";
    const [report] = await db.insert(reportsTable).values({ contentType, contentId, reporterId, reason, notes }).returning();
    res.status(201).json(report);
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

function toAdminPayment(o: any) {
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
    proofScreenshotUrl: o.proofScreenshotUrl,
    transactionId: o.transactionId,
    smsTransactionId: o.smsTransactionId,
    smsAmount: o.smsAmount ? parseFloat(o.smsAmount) : null,
    matchScore: o.matchScore,
    adminNote: o.adminNote,
    createdAt: o.createdAt,
  };
}

function toWithdrawal(w: any) {
  return {
    id: w.id,
    creatorId: w.creatorId,
    amount: parseFloat(w.amount),
    bankName: w.bankName,
    accountNumber: w.accountNumber,
    accountName: w.accountName,
    status: w.status,
    adminNote: w.adminNote,
    requestedAt: w.requestedAt,
    processedAt: w.processedAt,
  };
}

export default router;
