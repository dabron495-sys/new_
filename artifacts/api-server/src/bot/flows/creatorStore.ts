import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, productsTable, postsTable, categoriesTable, eq, desc, formatETB } from "../db-helpers";
import { cleanReply, cleanEdit } from "../utils/messaging";

const DEFAULT_CATEGORIES: Array<{ slug: string; name: string; icon: string }> = [
  { slug: "music", name: "Music", icon: "🎵" },
  { slug: "photography", name: "Photography", icon: "📸" },
  { slug: "design", name: "Design", icon: "🎨" },
  { slug: "writing", name: "Writing", icon: "✍️" },
  { slug: "education", name: "Education", icon: "📚" },
  { slug: "video", name: "Video", icon: "🎬" },
  { slug: "software", name: "Software", icon: "💻" },
  { slug: "templates", name: "Templates", icon: "📄" },
  { slug: "general", name: "General", icon: "📦" },
];

async function getCategories() {
  const cats = await db.query.categoriesTable.findMany({ orderBy: (t: any, { asc }: any) => asc(t.name) }).catch(() => []);
  if (cats.length) return cats.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon ?? "📦" }));
  return DEFAULT_CATEGORIES;
}

// ── Store overview ──────────────────────────────────────────────────────────

export async function showStore(ctx: BotContext) {
  const products = await db.query.productsTable.findMany({
    where: eq(productsTable.creatorId, ctx.session.userId!),
    orderBy: desc(productsTable.createdAt),
    limit: 12,
  });
  const kb = new InlineKeyboard().text("➕ Add Product", "store:addproduct").row();
  if (products.length) {
    for (const p of products) {
      const label = `${p.status === "published" ? "🟢" : "⚪️"} ${p.title} — ${p.isFree ? "Free" : formatETB(p.price)}`;
      kb.text(label, `storeitem:${p.id}`).row();
    }
  }
  const published = products.filter((p) => p.status === "published").length;
  const totalSales = products.reduce((s, p) => s + p.salesCount, 0);
  await cleanReply(ctx,
    `🏪 *My Store*\n\n${products.length} product(s) listed · ${published} published · ${totalSales} total sales`,
    { parse_mode: "Markdown", reply_markup: kb },
  );
}

export async function showStoreItem(ctx: BotContext, productId: string) {
  const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, productId) });
  if (!product || product.creatorId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Not found" });
    return;
  }
  const kb = new InlineKeyboard();
  if (product.status !== "published") kb.text("🟢 Publish", `storeaction:publish:${product.id}`).row();
  else kb.text("⚪️ Archive", `storeaction:archive:${product.id}`).row();
  const text =
    `📦 *${product.title}*\n\n${product.description}\n\n` +
    `Price: ${product.isFree ? "Free" : formatETB(product.price)}\nCategory: ${product.category}\nStatus: ${product.status}\n` +
    `Sales: ${product.salesCount} · Views: ${product.viewCount} · ⭐ ${parseFloat(product.avgRating).toFixed(1)}`;
  await cleanEdit(ctx, text, { parse_mode: "Markdown", reply_markup: kb.text("🏠 Menu", "menu:home") });
}

export async function publishOrArchive(ctx: BotContext, action: "publish" | "archive", productId: string) {
  const product = await db.query.productsTable.findFirst({ where: eq(productsTable.id, productId) });
  if (!product || product.creatorId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Not found" });
    return;
  }
  await db
    .update(productsTable)
    .set({ status: action === "publish" ? "published" : "archived", updatedAt: new Date() })
    .where(eq(productsTable.id, product.id));
  await ctx.answerCallbackQuery({ text: action === "publish" ? "✅ Published!" : "Archived." });
  await showStoreItem(ctx, productId);
}

// ── Add Product flow (title → description → price → category → confirm) ────

export async function startAddProduct(ctx: BotContext) {
  ctx.session.pending = { kind: "awaiting_product_title" };
  await cleanReply(ctx,
    "📦 *New Product*\n\nLet's add your product step by step.\n\nFirst, what's the *title*?",
    { parse_mode: "Markdown" },
  );
}

export async function receiveProductTitle(ctx: BotContext, title: string) {
  if (title.length < 3 || title.length > 100) {
    await cleanReply(ctx, "Title must be between 3 and 100 characters. Try again.");
    return;
  }
  ctx.session.pending = { kind: "awaiting_product_description", title };
  await cleanReply(ctx,
    `Great! Now write a *description* for *${title}*.\n\nTell buyers what they'll get, what it's useful for, and any requirements.`,
    { parse_mode: "Markdown" },
  );
}

export async function receiveProductDescription(ctx: BotContext, title: string, description: string) {
  if (description.length < 10) {
    await cleanReply(ctx, "Description is too short. Please write at least 10 characters.");
    return;
  }
  ctx.session.pending = { kind: "awaiting_product_price", title, description };
  await cleanReply(ctx,
    "💰 What's the price in ETB?\n\nType a number, e.g. *250* — or type *0* to make it free.",
    { parse_mode: "Markdown" },
  );
}

export async function receiveProductPrice(ctx: BotContext, title: string, description: string, priceText: string) {
  const price = parseFloat(priceText.replace(/[^0-9.]/g, ""));
  if (Number.isNaN(price) || price < 0) {
    await cleanReply(ctx, "Please send a valid number, e.g. *250* or *0* for free.", { parse_mode: "Markdown" });
    return;
  }
  // Ask for category
  const cats = await getCategories();
  const kb = new InlineKeyboard();
  for (const c of cats) {
    kb.text(`${c.icon} ${c.name}`, `product_cat:${c.slug}:${encodeURIComponent(title)}:${encodeURIComponent(description)}:${price}`).row();
  }
  ctx.session.pending = { kind: "awaiting_product_category", title, description, price };
  await cleanReply(ctx,
    "🏷️ Which *category* best fits your product?",
    { parse_mode: "Markdown", reply_markup: kb },
  );
}

export async function receiveProductCategory(ctx: BotContext, category: string, title: string, description: string, price: number) {
  const isFree = price === 0;
  const [product] = await db
    .insert(productsTable)
    .values({
      title,
      description,
      price: String(price),
      isFree,
      category,
      creatorId: ctx.session.userId!,
      status: "draft",
    })
    .returning();
  ctx.session.pending = { kind: "none" };
  const kb = new InlineKeyboard()
    .text("🟢 Publish now", `storeaction:publish:${product.id}`)
    .row()
    .text("🏪 My Store", "store:home");
  await cleanReply(ctx,
    `✅ *Product created as a draft!*\n\n` +
      `📦 ${title}\n` +
      `💰 ${isFree ? "Free" : formatETB(price)}\n` +
      `🏷️ ${category}\n\n` +
      `Tap "Publish now" to make it visible to buyers, or find it later in 🏪 My Store.`,
    { parse_mode: "Markdown", reply_markup: kb },
  );
}

// ── Create Post flow (content → visibility) ──────────────────────────────────

export async function startCreatePost(ctx: BotContext) {
  ctx.session.pending = { kind: "awaiting_post_content" };
  await cleanReply(ctx,
    "✍️ *New Post*\n\nShare something with your followers — text, a tip, an update, or a preview.\n\nType your post content now.",
    { parse_mode: "Markdown" },
  );
}

export async function receivePostContent(ctx: BotContext, content: string) {
  if (content.length < 3) {
    await cleanReply(ctx, "Post content is too short. Write something a bit longer.");
    return;
  }
  ctx.session.pending = { kind: "awaiting_post_visibility", content };
  const kb = new InlineKeyboard()
    .text("🌍 Public — everyone", "post_vis:public")
    .row()
    .text("💎 Subscribers only", "post_vis:subscribers")
    .row()
    .text("🔒 Followers only", "post_vis:followers");
  await cleanReply(ctx,
    "👁️ Who can see this post?",
    { reply_markup: kb },
  );
}

export async function receivePostVisibility(ctx: BotContext, visibility: string, content: string) {
  // Map bot shorthand to DB enum values
  const vis = (visibility === "subscribers" ? "subscribers_only" : "public") as "public" | "subscribers_only";
  await db.insert(postsTable).values({ content, creatorId: ctx.session.userId!, visibility: vis });
  ctx.session.pending = { kind: "none" };
  const label = visibility === "subscribers" ? "subscribers only" : visibility === "followers" ? "followers only" : "everyone";
  await cleanReply(ctx,
    `✅ *Posted!*\n\nVisible to: ${label}`,
    { parse_mode: "Markdown" },
  );
}
