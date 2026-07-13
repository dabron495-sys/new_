import { db } from "@workspace/db";
import {
  usersTable,
  productsTable,
  walletsTable,
  notificationsTable,
  subscriptionSettingsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

/** Generate a short unique payment reference like SABA-ABC12345 */
export function generatePaymentRef(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let ref = "SABA-";
  for (let i = 0; i < 8; i++) {
    ref += chars[Math.floor(Math.random() * chars.length)];
  }
  return ref;
}

/** Platform payment accounts (configured via env or hardcoded for dev) */
export const PLATFORM_TELEBIRR = process.env["PLATFORM_TELEBIRR"] || "251911000000";
export const PLATFORM_CBE = process.env["PLATFORM_CBE"] || "1000000000000";

/** Fee rates */
export const BUYER_FEE_RATE = 0.075; // 7.5%
export const CREATOR_FEE_RATE = 0.075; // 7.5%
export const MIN_WITHDRAWAL = 500;

/** Ensure a wallet exists for a creator, creating one if needed */
export async function ensureWallet(creatorId: string) {
  const [existing] = await db
    .select()
    .from(walletsTable)
    .where(eq(walletsTable.creatorId, creatorId))
    .limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(walletsTable)
    .values({ creatorId })
    .returning();
  return created;
}

/** Ensure subscription settings exist for a creator */
export async function ensureSubscriptionSettings(creatorId: string) {
  const [existing] = await db
    .select()
    .from(subscriptionSettingsTable)
    .where(eq(subscriptionSettingsTable.creatorId, creatorId))
    .limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(subscriptionSettingsTable)
    .values({ creatorId })
    .returning();
  return created;
}

/** Send a notification to a user */
export async function createNotification(
  userId: string,
  type: string,
  title: string,
  message: string,
  relatedId?: string,
  relatedType?: string,
) {
  await db.insert(notificationsTable).values({
    userId,
    type,
    title,
    message,
    relatedId,
    relatedType,
  });
}

/** Format a user for API response */
export function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    telegramId: user.telegramId,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    location: user.location,
    role: user.role,
    isVerified: user.isVerified,
    isActive: user.isActive,
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    createdAt: user.createdAt.toISOString(),
  };
}
