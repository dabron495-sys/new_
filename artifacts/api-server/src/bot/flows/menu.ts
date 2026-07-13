import type { BotContext } from "../types";
import { mainMenuFor } from "../keyboards";
import { db, usersTable, eq } from "../db-helpers";
import { cleanReply } from "../utils/messaging";

export async function sendMainMenu(ctx: BotContext, text = "🏠 *Main Menu*\n\nWhat would you like to do?") {
  const role = ctx.session.role || "buyer";
  await cleanReply(ctx, text, { parse_mode: "Markdown", reply_markup: mainMenuFor(role) });
}

export async function refreshRole(ctx: BotContext) {
  if (!ctx.session.userId) return;
  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, ctx.session.userId) });
  if (user) ctx.session.role = user.role;
}

export async function sendHelp(ctx: BotContext) {
  await cleanReply(ctx,
    "*Sera Bot Help*\n\n" +
      "/start — Welcome + registration\n" +
      "/menu — Main menu\n" +
      "/help — This help message\n" +
      "/settings — Account settings\n" +
      "/cancel — Cancel the current action\n\n" +
      "Everything else is button-based — just tap your way around. You only need to type for search, listing titles/descriptions, messages, coupon codes, or custom amounts.",
    { parse_mode: "Markdown" },
  );
}

export async function cancelPending(ctx: BotContext) {
  ctx.session.pending = { kind: "none" };
  await sendMainMenu(ctx, "❌ Cancelled. What would you like to do next?");
}
