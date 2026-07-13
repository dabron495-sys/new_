import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import {
  db,
  productsTable,
  servicesTable,
  ordersTable,
  eq,
  createProductOrder,
  createServiceOrder,
  createNotification,
  formatETB,
} from "../db-helpers";
import { menuOnly } from "../keyboards";
import { cleanReply, cleanEdit } from "../utils/messaging";

export async function startProductPurchase(ctx: BotContext, productId: string) {
  const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, productId) });
  if (!product || product.status !== "published") {
    await ctx.answerCallbackQuery({ text: "No longer available" });
    return;
  }
  const order = await createProductOrder(ctx.session.userId!, product);
  if (product.isFree) {
    await cleanEdit(ctx,
      `✅ *Added to your Library!*\n\n"${product.title}" is now available under 📚 My Library.`,
      { parse_mode: "Markdown", reply_markup: menuOnly() },
    );
    return;
  }
  await sendPaymentInstructions(ctx, order);
}

export async function startServicePurchase(ctx: BotContext, serviceId: string) {
  const service = await db.query.servicesTable.findFirst({ where: eq(servicesTable.id, serviceId) });
  if (!service || service.status !== "published") {
    await ctx.answerCallbackQuery({ text: "No longer available" });
    return;
  }
  const order = await createServiceOrder(ctx.session.userId!, service);
  await sendPaymentInstructions(ctx, order);
}

export async function sendPaymentInstructions(ctx: BotContext, order: typeof ordersTable.$inferSelect) {
  const text =
    `💳 *Payment Instructions*\n\n` +
    `Item: ${order.itemTitle}\n` +
    `Amount: ${formatETB(order.total)}\n` +
    `Reference: \`${order.reference}\`\n\n` +
    `Send the exact amount to *one* of these:\n` +
    `📱 Telebirr: \`${order.telebirrPhone}\`\n` +
    `🏦 CBE: \`${order.cbeAccount}\`\n\n` +
    `Include the reference *${order.reference}* in the payment note if possible, then tap "I've Paid" below.`;
  const kb = new InlineKeyboard().text("✅ I've Paid", `paid:${order.id}`).row().text("❌ Cancel Order", `cancelorder:${order.id}`).row();
  kb.text("🏠 Menu", "menu:home");
  await cleanEdit(ctx, text, { parse_mode: "Markdown", reply_markup: kb });
}

export async function markPaidAskScreenshot(ctx: BotContext, orderId: string) {
  const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
  if (!order || order.buyerId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Order not found" });
    return;
  }
  await db.update(ordersTable).set({ status: "payment_sent" }).where(eq(ordersTable.id, order.id));
  ctx.session.pending = { kind: "awaiting_payment_screenshot", orderId: order.id };
  await cleanEdit(ctx,
    `📸 Great! Please send a *screenshot* of your payment confirmation now.`,
    { parse_mode: "Markdown" },
  );
}

export async function receivePaymentScreenshot(ctx: BotContext, orderId: string, fileId: string) {
  const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
  if (!order) return;
  await db.update(ordersTable).set({ proofScreenshotUrl: `telegram:${fileId}` }).where(eq(ordersTable.id, order.id));
  ctx.session.pending = { kind: "awaiting_txn_id", orderId: order.id };
  await cleanReply(ctx, "🔢 Got it! Now please type the *transaction ID* from your payment SMS/receipt.", {
    parse_mode: "Markdown",
  });
}

export async function receiveTxnId(ctx: BotContext, orderId: string, txnId: string) {
  const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
  if (!order) return;
  const [updated] = await db
    .update(ordersTable)
    .set({ transactionId: txnId, status: "awaiting_approval" })
    .where(eq(ordersTable.id, order.id))
    .returning();
  ctx.session.pending = { kind: "none" };
  if (updated.sellerId) {
    await createNotification(
      updated.sellerId,
      "order_awaiting_approval",
      "New order awaiting verification",
      `"${updated.itemTitle}" — order ${updated.reference} needs payment verification.`,
      updated.id,
      "order",
    );
  }
  await cleanReply(ctx,
    `✅ *Payment submitted for review!*\n\nReference: \`${updated.reference}\`\n` +
      `Our team (or the creator) will verify your payment shortly. You'll get a notification once it's confirmed.`,
    { parse_mode: "Markdown", reply_markup: menuOnly() },
  );
}

export async function cancelOrder(ctx: BotContext, orderId: string) {
  const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
  if (!order || order.buyerId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Order not found" });
    return;
  }
  if (!["initiated", "waiting_for_payment", "payment_sent"].includes(order.status)) {
    await ctx.answerCallbackQuery({ text: "Too late to cancel this order" });
    return;
  }
  await db.update(ordersTable).set({ status: "cancelled" }).where(eq(ordersTable.id, order.id));
  await cleanEdit(ctx, "❌ Order cancelled.", { reply_markup: menuOnly() });
}
