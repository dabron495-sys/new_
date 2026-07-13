import { Bot, session, InputFile } from "grammy";
import type { BotContext } from "./types";
import { initialSession } from "./types";
import { logger } from "../lib/logger";
import { cleanReply } from "./utils/messaging";
import { db, usersTable, conversationsTable, messagesTable, eq, and, or, createNotification } from "./db-helpers";
import { ensureRegistered, sendWelcome } from "./flows/registration";
import { sendMainMenu, sendHelp, cancelPending, refreshRole } from "./flows/menu";
import {
  showExploreRoot,
  showCategories,
  showProductsPage,
  showServicesPage,
  showProductDetail,
  showServiceDetail,
} from "./flows/explore";
import {
  startProductPurchase,
  startServicePurchase,
  markPaidAskScreenshot,
  receivePaymentScreenshot,
  receiveTxnId,
  cancelOrder,
} from "./flows/payment";
import { showLibrary, showLibraryItem, showNotifications, showMessages, showConversation } from "./flows/library";
import { showProfile, showSettings } from "./flows/profile";
import { showBecomeCreator, confirmBecomeCreator } from "./flows/becomeCreator";
import {
  showStore,
  showStoreItem,
  publishOrArchive,
  startAddProduct,
  receiveProductTitle,
  receiveProductDescription,
  receiveProductPrice,
  receiveProductCategory,
  startCreatePost,
  receivePostContent,
  receivePostVisibility,
} from "./flows/creatorStore";
import { showWallet, startWithdrawal, receiveWithdrawalAmount, receiveWithdrawalBank, receiveWithdrawalAccount } from "./flows/wallet";
import {
  startServiceRequest,
  receiveServiceRequestBrief,
  showServiceRequestsInbox,
  showServiceRequestDetail,
  actOnServiceRequest,
} from "./flows/serviceRequests";
import { showLivestreamMenu, startLivestreamAnnounce, receiveLivestreamTitle, receiveLivestreamLink } from "./flows/livestream";
import { matchSmsToOrder } from "./flows/smsMatching";
import { mainMenuFor } from "./keyboards";

const token = process.env["TELEGRAM_BOT_TOKEN"];
const STORAGE_CHANNEL_ID = process.env["TELEGRAM_STORAGE_CHANNEL_ID"];

export function createBot(): Bot<BotContext> | null {
  if (!token) {
    logger.warn("TELEGRAM_BOT_TOKEN not set — Telegram bot disabled.");
    return null;
  }

  const bot = new Bot<BotContext>(token);
  bot.use(session({ initial: initialSession }));

  bot.use(async (ctx, next) => {
    await ensureRegistered(ctx);
    await next();
  });

  // ── Commands ────────────────────────────────────────────────────────────
  bot.command("start", sendWelcome);
  bot.command("menu", async (ctx) => {
    await refreshRole(ctx);
    ctx.session.pending = { kind: "none" };
    await sendMainMenu(ctx);
  });
  bot.command("help", sendHelp);
  bot.command("settings", showSettings);
  bot.command("cancel", cancelPending);

  // ── Persistent menu button text handlers ───────────────────────────────
  bot.hears("🔍 Explore", showExploreRoot);
  bot.hears("📚 My Library", showLibrary);
  bot.hears("💬 Messages", showMessages);
  bot.hears("🔔 Notifications", showNotifications);
  bot.hears("👤 Profile", showProfile);
  bot.hears("⚙️ Settings", showSettings);
  bot.hears("🏪 Become Creator", showBecomeCreator);
  bot.hears("🏪 My Store", showStore);
  bot.hears("💰 Wallet", showWallet);
  bot.hears("📊 Analytics", async (ctx) => {
    await cleanReply(ctx, "📊 Analytics is available in more depth on the Sera web dashboard. Quick summary is in 🏪 My Store and 💰 Wallet.");
  });
  bot.hears("✍️ Create Post", startCreatePost);
  bot.hears("📋 Service Requests", showServiceRequestsInbox);
  bot.hears("📡 Livestream", showLivestreamMenu);

  // ── Callback query router ──────────────────────────────────────────────
  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    const [ns, ...rest] = data.split(":");

    try {
      switch (ns) {
        case "menu":
          ctx.session.pending = { kind: "none" };
          await ctx.answerCallbackQuery();
          await sendMainMenu(ctx);
          return;
        case "explore": {
          const [sub, a, b] = rest;
          await ctx.answerCallbackQuery();
          if (sub === "root") return showExploreRoot(ctx);
          if (sub === "categories") return showCategories(ctx);
          if (sub === "products") return showProductsPage(ctx, parseInt(a) || 1);
          if (sub === "services") return showServicesPage(ctx, parseInt(a) || 1);
          if (sub === "cat") return showProductsPage(ctx, parseInt(b) || 1, a);
          return;
        }
        case "product":
          await ctx.answerCallbackQuery();
          return showProductDetail(ctx, rest[0]);
        case "service":
          await ctx.answerCallbackQuery();
          return showServiceDetail(ctx, rest[0]);
        case "buy": {
          await ctx.answerCallbackQuery();
          if (rest[0] === "product") return startProductPurchase(ctx, rest[1]);
          if (rest[0] === "service") return startServiceRequest(ctx, rest[1]);
          return;
        }
        case "paid":
          await ctx.answerCallbackQuery();
          return markPaidAskScreenshot(ctx, rest[0]);
        case "cancelorder":
          await ctx.answerCallbackQuery();
          return cancelOrder(ctx, rest[0]);
        case "libitem":
          await ctx.answerCallbackQuery();
          return showLibraryItem(ctx, rest[0]);
        case "convo":
          await ctx.answerCallbackQuery();
          return showConversation(ctx, rest[0]);
        case "reply":
          await ctx.answerCallbackQuery();
          ctx.session.pending = { kind: "awaiting_message_text", conversationId: rest[0], toUserId: rest[1] };
          await cleanReply(ctx, "Type your reply:");
          return;
        case "becomecreator":
          await ctx.answerCallbackQuery();
          return confirmBecomeCreator(ctx);
        case "storeitem":
          await ctx.answerCallbackQuery();
          return showStoreItem(ctx, rest[0]);
        case "storeaction":
          await ctx.answerCallbackQuery();
          return publishOrArchive(ctx, rest[0] as "publish" | "archive", rest[1]);
        case "store":
          await ctx.answerCallbackQuery();
          if (rest[0] === "addproduct") return startAddProduct(ctx);
          if (rest[0] === "home") return showStore(ctx);
          return;
        case "product_cat": {
          // product_cat:<slug>:<title>:<description>:<price>
          await ctx.answerCallbackQuery();
          const [catSlug, ...rest2] = rest;
          // last element is price, rest joined is title+description
          // format: category:slug:title:description:price (all URL-encoded in creatorStore)
          const pending = ctx.session.pending;
          if (pending.kind !== "awaiting_product_category") return;
          return receiveProductCategory(ctx, catSlug, pending.title, pending.description, pending.price);
        }
        case "post_vis": {
          await ctx.answerCallbackQuery();
          const pending = ctx.session.pending;
          if (pending.kind !== "awaiting_post_visibility") return;
          return receivePostVisibility(ctx, rest[0], pending.content);
        }
        case "wallet":
          await ctx.answerCallbackQuery();
          if (rest[0] === "withdraw") return startWithdrawal(ctx);
          return;
        case "srview":
          await ctx.answerCallbackQuery();
          return showServiceRequestDetail(ctx, rest[0]);
        case "sraction":
          await ctx.answerCallbackQuery();
          return actOnServiceRequest(ctx, rest[0] as "accept" | "decline", rest[1]);
        case "livestream":
          await ctx.answerCallbackQuery();
          if (rest[0] === "start") return startLivestreamAnnounce(ctx);
          return;
        case "settings":
          await ctx.answerCallbackQuery();
          if (rest[0] === "bio") {
            await cleanReply(ctx, "Send your new bio text:");
          } else if (rest[0] === "location") {
            await cleanReply(ctx, "Send your new location:");
          } else if (rest[0] === "logout") {
            await cleanReply(ctx, "Web sessions are managed separately on the Sera app — use the Settings page there to log out of the browser.");
          }
          return;
        default:
          await ctx.answerCallbackQuery();
      }
    } catch (err) {
      logger.error({ err, data }, "callback_query handler error");
      await ctx.answerCallbackQuery({ text: "Something went wrong. Try /menu." }).catch(() => {});
    }
  });

  // ── Photo uploads (payment screenshots) ────────────────────────────────
  bot.on("message:photo", async (ctx) => {
    const pending = ctx.session.pending;
    if (pending.kind === "awaiting_payment_screenshot") {
      const photo = ctx.message.photo[ctx.message.photo.length - 1];
      await receivePaymentScreenshot(ctx, pending.orderId, photo.file_id);
      // Archive the proof in the private storage channel, if configured, so
      // admins have a durable audit trail independent of the buyer's chat.
      if (STORAGE_CHANNEL_ID) {
        try {
          await ctx.api.forwardMessage(STORAGE_CHANNEL_ID, ctx.chat.id, ctx.message.message_id);
        } catch (err) {
          logger.error({ err }, "Failed to forward payment screenshot to storage channel");
        }
      }
      return;
    }
    await cleanReply(ctx, "Thanks for the photo! If this was a payment proof, please use the ✅ I've Paid button on your order first.");
  });

  // ── SMS-matching intake channel ─────────────────────────────────────────
  // Admins forward bank/mobile-money SMS notifications (or paste the text)
  // into the private storage channel; the bot parses and matches them here.
  if (STORAGE_CHANNEL_ID) {
    bot.on("channel_post:text", async (ctx) => {
      if (String(ctx.chat.id) !== String(STORAGE_CHANNEL_ID)) return;
      await matchSmsToOrder(bot, ctx.channelPost.text);
    });
  }

  // ── Free text routing (only for pending flows expecting text) ─────────
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith("/")) return; // unknown command, ignore
    const pending = ctx.session.pending;

    switch (pending.kind) {
      case "awaiting_txn_id":
        return receiveTxnId(ctx, pending.orderId, text);
      case "awaiting_product_title":
        return receiveProductTitle(ctx, text);
      case "awaiting_product_description":
        return receiveProductDescription(ctx, pending.title, text);
      case "awaiting_product_price":
        return receiveProductPrice(ctx, pending.title, pending.description, text);
      case "awaiting_post_content":
        return receivePostContent(ctx, text);
      case "awaiting_service_request_brief":
        return receiveServiceRequestBrief(ctx, pending.serviceId, text);
      case "awaiting_withdrawal_amount":
        return receiveWithdrawalAmount(ctx, text);
      case "awaiting_withdrawal_bank":
        return receiveWithdrawalBank(ctx, pending.amount, text);
      case "awaiting_withdrawal_account":
        return receiveWithdrawalAccount(ctx, pending.amount, pending.bankName, text);
      case "awaiting_livestream_title":
        return receiveLivestreamTitle(ctx, text);
      case "awaiting_livestream_link":
        return receiveLivestreamLink(ctx, pending.title, text);
      case "awaiting_message_text": {
        const [msg] = await db
          .insert(messagesTable)
          .values({ conversationId: pending.conversationId, senderId: ctx.session.userId!, content: text })
          .returning();
        await db
          .update(conversationsTable)
          .set({ lastMessage: text, lastMessageAt: new Date() })
          .where(eq(conversationsTable.id, pending.conversationId));
        await createNotification(pending.toUserId, "new_message", "New message", text.slice(0, 80), pending.conversationId, "conversation");
        ctx.session.pending = { kind: "none" };
        await cleanReply(ctx, "✅ Sent.");
        return;
      }
      default:
        await cleanReply(ctx,
          "I didn't understand that. Use the buttons below, or type /menu to see all options.",
          { reply_markup: mainMenuFor(ctx.session.role || "buyer") },
        );
    }
  });

  bot.catch((err) => {
    logger.error({ err: err.error }, "Unhandled bot error");
  });

  return bot;
}
