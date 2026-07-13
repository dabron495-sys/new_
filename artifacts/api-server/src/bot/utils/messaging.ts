import type { BotContext } from "../types";
import type { InlineKeyboard, Keyboard } from "grammy";
import { logger } from "../../lib/logger";

/**
 * Clean-send: deletes the previous bot message, sends a new one,
 * and stores the new message ID in session for the next cleanup.
 * 
 * This ensures the user always sees ONE clean screen, not a scroll of old menus.
 */
export async function cleanReply(
  ctx: BotContext,
  text: string,
  options?: {
    parse_mode?: "Markdown" | "MarkdownV2" | "HTML";
    reply_markup?: InlineKeyboard | Keyboard;
  },
): Promise<void> {
  // Delete previous bot message if we have one
  await deletePreviousBotMessage(ctx);

  // Send new message
  const sent = await ctx.reply(text, options);

  // Track this message for cleanup on the next interaction
  ctx.session.lastBotMessageId = sent.message_id;
}

/**
 * Clean-send for callback queries: edits the existing message instead of
 * delete+send. Falls back to cleanReply if editing fails.
 */
export async function cleanEdit(
  ctx: BotContext,
  text: string,
  options?: {
    parse_mode?: "Markdown" | "MarkdownV2" | "HTML";
    reply_markup?: InlineKeyboard;
  },
): Promise<void> {
  try {
    if (ctx.callbackQuery?.message) {
      await ctx.editMessageText(text, options);
      // The edited message keeps the same ID, so update tracking
      ctx.session.lastBotMessageId = ctx.callbackQuery.message.message_id;
      return;
    }
  } catch (err) {
    // Message might be too old or already deleted — fall back to cleanReply
    logger.debug({ err }, "editMessageText failed, falling back to cleanReply");
  }
  await cleanReply(ctx, text, options);
}

/**
 * Delete the previous bot message tracked in session.
 * Silently ignores errors (message already deleted, too old, etc.).
 */
async function deletePreviousBotMessage(ctx: BotContext): Promise<void> {
  const msgId = ctx.session.lastBotMessageId;
  if (!msgId) return;

  try {
    await ctx.api.deleteMessage(ctx.chat!.id, msgId);
  } catch {
    // Ignore — message may already be deleted or too old
  }
  ctx.session.lastBotMessageId = null;
}

/**
 * Escape special Markdown characters for grammY Markdown parse mode.
 */
export function escapeMd(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
}
