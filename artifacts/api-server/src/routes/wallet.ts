import { Router } from "express";
import { db } from "@workspace/db";
import { walletsTable, walletTransactionsTable, withdrawalsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireCreator, type AuthRequest } from "../lib/auth";

const router = Router();

// GET /wallet
router.get("/wallet", requireCreator, async (req: AuthRequest, res) => {
  try {
    let wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, req.userId!) });
    if (!wallet) {
      const [created] = await db.insert(walletsTable).values({ creatorId: req.userId! }).returning();
      wallet = created;
    }
    res.json({
      id: wallet.id,
      availableBalance: parseFloat(wallet.availableBalance || "0"),
      pendingBalance: parseFloat(wallet.pendingBalance || "0"),
      totalEarned: parseFloat(wallet.totalEarned || "0"),
      totalWithdrawn: parseFloat(wallet.totalWithdrawn || "0"),
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /wallet/transactions
router.get("/wallet/transactions", requireCreator, async (req: AuthRequest, res) => {
  try {
    const wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, req.userId!) });
    if (!wallet) { res.json([]); return; }
    const { page = "1", limit = "20" } = req.query as any;
    const transactions = await db.query.walletTransactionsTable.findMany({
      where: eq(walletTransactionsTable.walletId, wallet.id),
      orderBy: desc(walletTransactionsTable.createdAt),
      limit: Math.min(parseInt(limit) || 20, 100),
      offset: ((parseInt(page) || 1) - 1) * (parseInt(limit) || 20),
    });
    res.json(transactions.map((t) => ({
      id: t.id,
      type: t.type,
      direction: t.direction,
      amount: parseFloat(t.amount),
      description: t.description,
      referenceId: t.referenceId,
      balanceAfter: parseFloat(t.balanceAfter),
      createdAt: t.createdAt,
    })));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// POST /wallet/withdraw
router.post("/wallet/withdraw", requireCreator, async (req: AuthRequest, res) => {
  try {
    const { amount, bankName, accountNumber, accountName } = req.body;
    if (!amount || !bankName || !accountNumber || !accountName) {
      res.status(400).json({ error: { code: "INVALID_INPUT", message: "amount, bankName, accountNumber, accountName required", status: 400 } });
      return;
    }
    if (amount < 500) {
      res.status(400).json({ error: { code: "MIN_AMOUNT", message: "Minimum withdrawal is 500 ETB", status: 400 } });
      return;
    }
    const wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, req.userId!) });
    if (!wallet || parseFloat(wallet.availableBalance || "0") < amount) {
      res.status(400).json({ error: { code: "INSUFFICIENT_BALANCE", message: "Insufficient balance", status: 400 } });
      return;
    }
    // Check for pending withdrawal
    const pending = await db.query.withdrawalsTable.findFirst({
      where: eq(withdrawalsTable.creatorId, req.userId!),
    });
    if (pending && ["pending", "approved"].includes(pending.status)) {
      res.status(409).json({ error: { code: "PENDING_WITHDRAWAL", message: "You already have a pending withdrawal", status: 409 } });
      return;
    }
    // Deduct from wallet
    await db.update(walletsTable).set({
      availableBalance: String(parseFloat(wallet.availableBalance || "0") - amount),
      updatedAt: new Date(),
    }).where(eq(walletsTable.id, wallet.id));

    const [withdrawal] = await db.insert(withdrawalsTable).values({
      creatorId: req.userId!,
      walletId: wallet.id,
      amount: String(amount),
      bankName,
      accountNumber,
      accountName,
    }).returning();
    res.status(201).json(toWithdrawal(withdrawal));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /wallet/withdrawals
router.get("/wallet/withdrawals", requireCreator, async (req: AuthRequest, res) => {
  try {
    const withdrawals = await db.query.withdrawalsTable.findMany({
      where: eq(withdrawalsTable.creatorId, req.userId!),
      orderBy: desc(withdrawalsTable.requestedAt),
      limit: 50,
    });
    res.json(withdrawals.map(toWithdrawal));
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

// GET /wallet/dashboard-stats
router.get("/wallet/dashboard-stats", requireCreator, async (req: AuthRequest, res) => {
  try {
    const wallet = await db.query.walletsTable.findFirst({ where: eq(walletsTable.creatorId, req.userId!) });
    res.json({
      availableBalance: parseFloat(wallet?.availableBalance || "0"),
      pendingBalance: parseFloat(wallet?.pendingBalance || "0"),
      totalEarned: parseFloat(wallet?.totalEarned || "0"),
      totalWithdrawn: parseFloat(wallet?.totalWithdrawn || "0"),
      revenueData: [],
    });
  } catch {
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error", status: 500 } });
  }
});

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
