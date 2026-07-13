import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, usersTable, ordersTable, eq, and } from "../db-helpers";
import { cleanReply } from "../utils/messaging";

export async function showProfile(ctx: BotContext) {
  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, ctx.session.userId!) });
  if (!user) return;
  const purchaseCount = (
    await db.query.ordersTable.findMany({ where: and(eq(ordersTable.buyerId, user.id), eq(ordersTable.status, "completed")) })
  ).length;
  const text =
    `👤 *${user.displayName}*\n@${user.username}${user.isVerified ? " ✅" : ""}\n\n` +
    `Role: ${user.role}\n` +
    `Bio: ${user.bio || "—"}\n` +
    `Location: ${user.location || "—"}\n` +
    `Followers: ${user.followerCount} · Following: ${user.followingCount}\n` +
    `Purchases: ${purchaseCount}\n` +
    `Joined: ${new Date(user.createdAt).toLocaleDateString()}`;
  await cleanReply(ctx, text, { parse_mode: "Markdown" });
}

export async function showSettings(ctx: BotContext) {
  const kb = new InlineKeyboard()
    .text("✏️ Edit Bio", "settings:bio").row()
    .text("📍 Edit Location", "settings:location").row()
    .text("🚪 Log out of web session", "settings:logout").row();
  await cleanReply(ctx, "⚙️ *Settings*\n\nManage your account:", { parse_mode: "Markdown", reply_markup: kb });
}
