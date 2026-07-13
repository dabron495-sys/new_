import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, usersTable, eq } from "../db-helpers";
import { cleanReply } from "../utils/messaging";

// NOTE: Telegram bots cannot host real video livestreams themselves. This flow
// lets a creator announce/schedule a livestream (e.g. hosted on Telegram's
// native Video Chat, YouTube, or another platform) and notifies followers with
// a join link -- it does not stream video through the bot itself.

export async function showLivestreamMenu(ctx: BotContext) {
  const kb = new InlineKeyboard().text("📡 Announce a Livestream", "livestream:start");
  await cleanReply(ctx,
    "📡 *Livestream*\n\nAnnounce an upcoming livestream to your followers. Host the stream itself on Telegram Video Chat, YouTube, or your platform of choice, and share the link here.",
    { parse_mode: "Markdown", reply_markup: kb },
  );
}

export async function startLivestreamAnnounce(ctx: BotContext) {
  ctx.session.pending = { kind: "awaiting_livestream_title" };
  await cleanReply(ctx, "What's the livestream title?");
}

export async function receiveLivestreamTitle(ctx: BotContext, title: string) {
  ctx.session.pending = { kind: "awaiting_livestream_link", title };
  await cleanReply(ctx, "Send the join link for your stream (Telegram Video Chat / YouTube / other).");
}

export async function receiveLivestreamLink(ctx: BotContext, title: string, link: string) {
  ctx.session.pending = { kind: "none" };
  const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, ctx.session.userId!) });
  await cleanReply(ctx,
    `📡 *Livestream announced!*\n\n"${title}" by ${creator?.displayName}\n🔗 ${link}\n\n` +
      `Share this message with your audience -- follower broadcast messaging is not wired up yet, so for now this confirms the announcement was created.`,
    { parse_mode: "Markdown" },
  );
}
