import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, usersTable, eq } from "../db-helpers";
import { cleanReply, cleanEdit } from "../utils/messaging";

export async function showBecomeCreator(ctx: BotContext) {
  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, ctx.session.userId!) });
  if (user?.role === "creator" || user?.role === "admin") {
    await cleanReply(ctx, "🏪 You're already a creator! Use 🏪 My Store to manage your listings.");
    return;
  }
  const kb = new InlineKeyboard().text("✅ Become a Creator (Free)", "becomecreator:confirm");
  await cleanReply(ctx,
    "🏪 *Become a Creator*\n\n" +
      "Sell digital products, offer services, post exclusive content, and earn money from your audience on Sera.\n\n" +
      "It's free to start. Tap below to activate your creator account instantly.",
    { parse_mode: "Markdown", reply_markup: kb },
  );
}

export async function confirmBecomeCreator(ctx: BotContext) {
  await db.update(usersTable).set({ role: "creator" }).where(eq(usersTable.id, ctx.session.userId!));
  ctx.session.role = "creator";
  await cleanEdit(ctx,
    "🎉 *You're now a creator!*\n\nUse 🏪 My Store to add your first product or service, and 💰 Wallet to track earnings.",
    { parse_mode: "Markdown" },
  );
}
