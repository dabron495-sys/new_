import type { BotContext } from "../types";
import { getUserByTelegramId, registerTelegramUser, db, usersTable, eq } from "../db-helpers";
import { isAdminTelegramId } from "../../lib/auth";
import { mainMenuFor } from "../keyboards";
import { cleanReply, escapeMd } from "../utils/messaging";

export async function ensureRegistered(ctx: BotContext): Promise<boolean> {
  if (ctx.session.userId) return true;
  const from = ctx.from;
  if (!from) return false;

  let user = await getUserByTelegramId(from.id);
  if (!user) {
    user = await registerTelegramUser({
      telegramId: from.id,
      firstName: from.first_name || "Buyer",
      lastName: from.last_name,
      telegramUsername: from.username,
    });
  } else if (isAdminTelegramId(from.id) && user.role !== "admin") {
    // Promote pre-existing users listed in ADMIN_TELEGRAM_IDS.
    const [updated] = await db
      .update(usersTable)
      .set({ role: "admin", updatedAt: new Date() })
      .where(eq(usersTable.id, user.id))
      .returning();
    user = updated;
  }
  ctx.session.userId = user.id;
  ctx.session.role = user.role;
  return true;
}

export async function sendWelcome(ctx: BotContext) {
  await ensureRegistered(ctx);
  const name = ctx.from?.first_name || "there";
  await cleanReply(ctx,
    `👋 Welcome to *Sera*, ${escapeMd(name)}!\n\n` +
      `Ethiopia's creator marketplace — buy and sell digital products, services, and exclusive content, right here in Telegram.\n\n` +
      `Use the menu below to get started, or type /menu anytime.`,
    { parse_mode: "Markdown", reply_markup: mainMenuFor(ctx.session.role || "buyer") },
  );
}

// Re-export escapeMd from utils for backward compatibility
export { escapeMd } from "../utils/messaging";
