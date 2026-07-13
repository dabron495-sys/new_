import type { Bot } from "grammy";
import type { BotContext } from "../types";
import { db, ordersTable, usersTable, eq, inArray, createNotification } from "../db-helpers";
import { logger } from "../../lib/logger";

/**
 * Parses forwarded Ethiopian bank/mobile-money SMS notification text
 * (Telebirr, CBE, and generic "received ETB ..." formats) into a
 * structured shape we can match against pending orders.
 */
export interface ParsedSms {
  amount: number | null;
  reference: string | null;
  txnId: string | null;
}

export function parseSmsText(text: string): ParsedSms {
  const amountMatch = text.match(/(?:ETB|Birr)\s*([\d,]+\.?\d*)/i) || text.match(/([\d,]+\.\d{2})\s*(?:ETB|Birr)/i);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, "")) : null;

  // Telebirr / CBE transaction id patterns: "Transaction ID: ABC123", "TxnId ABC123", "Ref No ABC123"
  const txnMatch = text.match(/(?:transaction\s*id|txn\s*id|txn|reciept\s*no)\s*[:\-]?\s*([A-Za-z0-9]{6,})/i);
  const txnId = txnMatch ? txnMatch[1] : null;

  // Our own payment reference format is "SERA-XXXXXXXX"
  const refMatch = text.match(/SERA-[A-Z0-9]{8}/i);
  const reference = refMatch ? refMatch[0].toUpperCase() : null;

  return { amount, reference, txnId };
}

/** Attempts to match a parsed SMS against an outstanding order and records the result. */
export async function matchSmsToOrder(bot: Bot<BotContext>, rawText: string) {
  const parsed = parseSmsText(rawText);
  if (parsed.amount === null && !parsed.reference) {
    return; // Not a recognizable payment notification — ignore silently.
  }

  const candidates = await db.query.ordersTable.findMany({
    where: inArray(ordersTable.status, ["payment_sent", "awaiting_approval"]),
  });

  let best: { order: (typeof candidates)[number]; score: number } | null = null;
  for (const order of candidates) {
    let score = 0;
    if (parsed.reference && order.reference.toUpperCase() === parsed.reference) score += 70;
    if (parsed.amount !== null && Math.abs(parseFloat(order.total) - parsed.amount) < 0.01) score += 30;
    if (parsed.txnId && order.transactionId && order.transactionId.toUpperCase() === parsed.txnId.toUpperCase()) score += 20;
    if (score > 0 && (!best || score > best.score)) best = { order, score };
  }

  if (!best) return;

  const { order, score } = best;
  const [updated] = await db
    .update(ordersTable)
    .set({
      smsTransactionId: parsed.txnId,
      smsAmount: parsed.amount !== null ? String(parsed.amount) : null,
      smsReference: parsed.reference,
      matchScore: Math.min(score, 100),
    })
    .where(eq(ordersTable.id, order.id))
    .returning();

  if (updated.sellerId) {
    await createNotification(
      updated.sellerId,
      "order_awaiting_approval",
      "Payment SMS matched",
      `A bank SMS matched order ${updated.reference} with ${Math.min(score, 100)}% confidence.`,
      updated.id,
      "order",
    );
  }

  // Notify all configured admins directly in Telegram so they can verify quickly.
  const adminIds = (process.env["ADMIN_TELEGRAM_IDS"] || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const admins = adminIds.length
    ? await db.query.usersTable.findMany({ where: inArray(usersTable.telegramId, adminIds.map(Number)) })
    : [];

  const text =
    `🔎 *SMS match found* (${Math.min(score, 100)}% confidence)\n\n` +
    `Order: \`${updated.reference}\`\n` +
    `Item: ${updated.itemTitle}\n` +
    `Expected: ${updated.total}\n` +
    `SMS amount: ${parsed.amount ?? "—"}\n` +
    `SMS txn ID: ${parsed.txnId ?? "—"}\n\n` +
    `Review in 💳 Admin → Payments to approve or reject.`;

  for (const admin of admins) {
    try {
      await bot.api.sendMessage(admin.telegramId, text, { parse_mode: "Markdown" });
    } catch (err) {
      logger.error({ err, adminId: admin.id }, "Failed to notify admin of SMS match");
    }
  }
}
