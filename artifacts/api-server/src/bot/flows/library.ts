import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, ordersTable, productsTable, notificationsTable, conversationsTable, messagesTable, usersTable, eq, and, desc } from "../db-helpers";
import { menuOnly } from "../keyboards";
import { cleanReply, cleanEdit } from "../utils/messaging";

export async function showLibrary(ctx: BotContext) {
  const orders = await db.query.ordersTable.findMany({
    where: and(eq(ordersTable.buyerId, ctx.session.userId!), eq(ordersTable.status, "completed"), eq(ordersTable.type, "product")),
    orderBy: desc(ordersTable.completedAt),
    limit: 20,
  });
  if (orders.length === 0) {
    await cleanReply(ctx, "📚 *My Library*\n\nYou haven't purchased anything yet. Tap 🔍 Explore to discover products!", {
      parse_mode: "Markdown",
    });
    return;
  }
  const kb = new InlineKeyboard();
  for (const o of orders) kb.text(o.itemTitle, `libitem:${o.id}`).row();
  await cleanReply(ctx, `📚 *My Library* (${orders.length} items)`, { parse_mode: "Markdown", reply_markup: kb });
}

export async function showLibraryItem(ctx: BotContext, orderId: string) {
  const order = await db.query.ordersTable.findFirst({ where: eq(ordersTable.id, orderId) });
  if (!order || order.buyerId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Not found" });
    return;
  }
  const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, order.itemId) });
  const text = `📦 *${order.itemTitle}*\n\nPurchased: ${new Date(order.completedAt || order.createdAt).toLocaleDateString()}`;
  const kb = new InlineKeyboard();
  if (product?.fileUrl) kb.url("⬇️ Download", product.fileUrl).row();
  await cleanEdit(ctx, text, { parse_mode: "Markdown", reply_markup: kb.text("🏠 Menu", "menu:home") });
}

export async function showNotifications(ctx: BotContext) {
  const items = await db.query.notificationsTable.findMany({
    where: eq(notificationsTable.userId, ctx.session.userId!),
    orderBy: desc(notificationsTable.createdAt),
    limit: 10,
  });
  if (items.length === 0) {
    await cleanReply(ctx, "🔔 *Notifications*\n\nNothing yet — you're all caught up.", { parse_mode: "Markdown" });
    return;
  }
  await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.userId, ctx.session.userId!));
  const lines = items.map((n) => `${n.isRead ? "" : "🆕 "}*${n.title}*\n${n.message}`).join("\n\n");
  await cleanReply(ctx, `🔔 *Notifications*\n\n${lines}`, { parse_mode: "Markdown" });
}

export async function showMessages(ctx: BotContext) {
  const convos = await db.query.conversationsTable.findMany({
    where: (t: any, { or, eq: eqOp }: any) => or(eqOp(t.user1Id, ctx.session.userId!), eqOp(t.user2Id, ctx.session.userId!)),
    orderBy: desc(conversationsTable.lastMessageAt),
    limit: 10,
  });
  if (convos.length === 0) {
    await cleanReply(ctx, "💬 *Messages*\n\nNo conversations yet. Visit a creator's profile to start one.", { parse_mode: "Markdown" });
    return;
  }
  const kb = new InlineKeyboard();
  for (const c of convos) {
    const otherId = c.user1Id === ctx.session.userId ? c.user2Id : c.user1Id;
    const other = await db.query.usersTable.findFirst({ where: eq(usersTable.id, otherId) });
    kb.text(`${other?.displayName || "User"}: ${(c.lastMessage || "").slice(0, 30)}`, `convo:${c.id}`).row();
  }
  await cleanReply(ctx, "💬 *Messages*", { parse_mode: "Markdown", reply_markup: kb });
}

export async function showConversation(ctx: BotContext, conversationId: string) {
  const convo = await db.query.conversationsTable.findFirst({ where: eq(conversationsTable.id, conversationId) });
  if (!convo) {
    await ctx.answerCallbackQuery({ text: "Not found" });
    return;
  }
  const otherId = convo.user1Id === ctx.session.userId ? convo.user2Id : convo.user1Id;
  const msgs = await db.query.messagesTable.findMany({
    where: eq(messagesTable.conversationId, conversationId),
    orderBy: desc(messagesTable.createdAt),
    limit: 10,
  });
  const lines = msgs
    .reverse()
    .map((m) => `${m.senderId === ctx.session.userId ? "You" : "Them"}: ${m.content || "[image]"}`)
    .join("\n");
  const kb = new InlineKeyboard().text("✍️ Reply", `reply:${conversationId}:${otherId}`).row();
  await cleanEdit(ctx, `💬 *Conversation*\n\n${lines || "No messages yet."}`, {
    parse_mode: "Markdown",
    reply_markup: kb.text("🏠 Menu", "menu:home"),
  });
}
