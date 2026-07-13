import { db } from "@workspace/db";
import {
  usersTable,
  productsTable,
  servicesTable,
  ordersTable,
  walletsTable,
  walletTransactionsTable,
  withdrawalsTable,
  postsTable,
  notificationsTable,
  conversationsTable,
  messagesTable,
  serviceRequestsTable,
  categoriesTable,
} from "@workspace/db/schema";
import { eq, and, desc, or, sql, inArray } from "drizzle-orm";
import { ensureWallet, generatePaymentRef, createNotification, PLATFORM_TELEBIRR, PLATFORM_CBE } from "../lib/helpers";
import { isAdminTelegramId } from "../lib/auth";

export { ensureWallet, generatePaymentRef, createNotification, PLATFORM_TELEBIRR, PLATFORM_CBE };
export {
  usersTable,
  productsTable,
  servicesTable,
  ordersTable,
  walletsTable,
  walletTransactionsTable,
  withdrawalsTable,
  postsTable,
  notificationsTable,
  conversationsTable,
  messagesTable,
  serviceRequestsTable,
  categoriesTable,
  eq,
  and,
  desc,
  or,
  sql,
  inArray,
  db,
};

const BUYER_FEE_RATE = 0.15;

/** Fetch a user by their Telegram numeric id */
export async function getUserByTelegramId(telegramId: number) {
  return db.query.usersTable.findFirst({ where: eq(usersTable.telegramId, telegramId) });
}

/** Register a new Sera user from Telegram profile info */
export async function registerTelegramUser(opts: {
  telegramId: number;
  firstName: string;
  lastName?: string;
  telegramUsername?: string;
}) {
  const displayName = [opts.firstName, opts.lastName].filter(Boolean).join(" ") || `User ${opts.telegramId}`;
  let username = (opts.telegramUsername || `user${opts.telegramId}`).toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!username) username = `user${opts.telegramId}`;

  const existingUsername = await db.query.usersTable.findFirst({ where: eq(usersTable.username, username) });
  if (existingUsername) username = `${username}${opts.telegramId}`;

  const [user] = await db
    .insert(usersTable)
    .values({
      telegramId: opts.telegramId,
      username,
      displayName,
      role: isAdminTelegramId(opts.telegramId) ? "admin" : "buyer",
    })
    .returning();
  return user;
}

export async function getWalletSummary(creatorId: string) {
  const wallet = await ensureWallet(creatorId);
  const recent = await db.query.walletTransactionsTable.findMany({
    where: eq(walletTransactionsTable.walletId, wallet.id),
    orderBy: desc(walletTransactionsTable.createdAt),
    limit: 5,
  });
  return { wallet, recent };
}

export async function createProductOrder(buyerId: string, product: typeof productsTable.$inferSelect) {
  const amount = parseFloat(product.price);
  const fee = product.isFree ? 0 : amount * BUYER_FEE_RATE;
  const total = amount;
  const reference = generatePaymentRef();
  const [order] = await db
    .insert(ordersTable)
    .values({
      type: "product",
      itemId: product.id,
      itemTitle: product.title,
      buyerId,
      sellerId: product.creatorId,
      amount: String(amount),
      fee: String(fee),
      total: String(total),
      reference,
      status: product.isFree ? "completed" : "waiting_for_payment",
      telebirrPhone: PLATFORM_TELEBIRR,
      cbeAccount: PLATFORM_CBE,
    })
    .returning();
  if (product.isFree) {
    await db.update(productsTable).set({ salesCount: sql`sales_count + 1` }).where(eq(productsTable.id, product.id));
  }
  return order;
}

export async function createServiceOrder(buyerId: string, service: typeof servicesTable.$inferSelect) {
  const amount = parseFloat(service.price);
  const fee = amount * BUYER_FEE_RATE;
  const reference = generatePaymentRef();
  const [order] = await db
    .insert(ordersTable)
    .values({
      type: "service",
      itemId: service.id,
      itemTitle: service.title,
      buyerId,
      sellerId: service.creatorId,
      amount: String(amount),
      fee: String(fee),
      total: String(amount),
      reference,
      status: "waiting_for_payment",
      telebirrPhone: PLATFORM_TELEBIRR,
      cbeAccount: PLATFORM_CBE,
    })
    .returning();
  return order;
}

export function formatETB(amount: number | string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ETB`;
}
