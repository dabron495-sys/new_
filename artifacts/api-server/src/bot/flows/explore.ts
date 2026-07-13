import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, productsTable, servicesTable, categoriesTable, usersTable, eq, and, desc } from "../db-helpers";
import { formatETB } from "../db-helpers";
import { explorePickKind, backMenuRow, paginated } from "../keyboards";
import { cleanReply, cleanEdit } from "../utils/messaging";

const PAGE_SIZE = 6;

export async function showExploreRoot(ctx: BotContext) {
  await cleanReply(ctx, "🔍 *Explore Sera*\n\nWhat do you want to browse?", {
    parse_mode: "Markdown",
    reply_markup: explorePickKind(),
  });
}

export async function showCategories(ctx: BotContext) {
  const cats = await db.query.categoriesTable.findMany({ orderBy: (t: any, { asc }: any) => asc(t.name) });
  const kb = new InlineKeyboard();
  if (cats.length === 0) {
    await ctx.editMessageText("No categories yet.", { reply_markup: backMenuRow(new InlineKeyboard(), "explore:root") });
    return;
  }
  for (const c of cats) kb.text(`${c.name} (${c.productCount})`, `explore:cat:${c.slug}:1`).row();
  backMenuRow(kb, "explore:root");
  await ctx.editMessageText("🏷️ *Categories*", { parse_mode: "Markdown", reply_markup: kb });
}

export async function showProductsPage(ctx: BotContext, page: number, category?: string) {
  const conditions = [eq(productsTable.status, "published")];
  if (category) conditions.push(eq(productsTable.category, category));
  const items = await db.query.productsTable.findMany({
    where: and(...conditions),
    orderBy: desc(productsTable.createdAt),
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  const hasMore = items.length > PAGE_SIZE;
  const pageItems = items.slice(0, PAGE_SIZE);

  if (pageItems.length === 0) {
    const kb = backMenuRow(new InlineKeyboard(), "explore:root");
    await safeEdit(ctx, "📦 No products found.", kb);
    return;
  }

  const kb = new InlineKeyboard();
  for (const p of pageItems) {
    const priceLabel = p.isFree ? "Free" : formatETB(p.price);
    kb.text(`${p.title} — ${priceLabel}`, `product:${p.id}`).row();
  }
  const prefix = category ? `explore:cat:${category}` : "explore:products";
  paginated(kb, prefix, page, hasMore, category ? "explore:categories" : "explore:root");
  await safeEdit(ctx, `📦 *Products* (page ${page})`, kb);
}

export async function showServicesPage(ctx: BotContext, page: number) {
  const items = await db.query.servicesTable.findMany({
    where: eq(servicesTable.status, "published"),
    orderBy: desc(servicesTable.createdAt),
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  const hasMore = items.length > PAGE_SIZE;
  const pageItems = items.slice(0, PAGE_SIZE);
  if (pageItems.length === 0) {
    await safeEdit(ctx, "🛠️ No services found.", backMenuRow(new InlineKeyboard(), "explore:root"));
    return;
  }
  const kb = new InlineKeyboard();
  for (const s of pageItems) kb.text(`${s.title} — ${formatETB(s.price)}`, `service:${s.id}`).row();
  paginated(kb, "explore:services", page, hasMore, "explore:root");
  await safeEdit(ctx, `🛠️ *Services* (page ${page})`, kb);
}

export async function showProductDetail(ctx: BotContext, productId: string) {
  const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, productId) });
  if (!product) {
    await safeEdit(ctx, "That product is no longer available.", backMenuRow(new InlineKeyboard(), "explore:root"));
    return;
  }
  const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, product.creatorId) });
  const priceLabel = product.isFree ? "Free" : formatETB(product.price);
  const text =
    `📦 *${product.title}*\n\n${product.description}\n\n` +
    `💰 Price: ${priceLabel}\n⭐ ${parseFloat(product.avgRating || "0").toFixed(1)} (${product.reviewCount} reviews) · 🛒 ${product.salesCount} sold\n` +
    `👤 by ${creator?.displayName || "Unknown"}${creator?.isVerified ? " ✅" : ""}`;
  const kb = new InlineKeyboard().text(product.isFree ? "⬇️ Get for Free" : "🛒 Buy Now", `buy:product:${product.id}`).row();
  backMenuRow(kb, "explore:products:1");
  await safeEdit(ctx, text, kb);
}

export async function showServiceDetail(ctx: BotContext, serviceId: string) {
  const service = await db.query.servicesTable.findFirst({ where: eq(servicesTable.id, serviceId) });
  if (!service) {
    await safeEdit(ctx, "That service is no longer available.", backMenuRow(new InlineKeyboard(), "explore:root"));
    return;
  }
  const creator = await db.query.usersTable.findFirst({ where: eq(usersTable.id, service.creatorId) });
  const text =
    `🛠️ *${service.title}*\n\n${service.description}\n\n` +
    `💰 Price: ${formatETB(service.price)}\n⏱️ Delivery: ${service.deliveryDays} day(s)\n` +
    `⭐ ${parseFloat(service.avgRating || "0").toFixed(1)} (${service.reviewCount} reviews)\n` +
    `👤 by ${creator?.displayName || "Unknown"}${creator?.isVerified ? " ✅" : ""}`;
  const kb = new InlineKeyboard().text("📝 Request This Service", `buy:service:${service.id}`).row();
  backMenuRow(kb, "explore:services:1");
  await safeEdit(ctx, text, kb);
}

async function safeEdit(ctx: BotContext, text: string, kb: InlineKeyboard) {
  await cleanEdit(ctx, text, { parse_mode: "Markdown", reply_markup: kb });
}
