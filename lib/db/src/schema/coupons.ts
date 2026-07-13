import { pgTable, text, integer, boolean, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const discountTypeEnum = pgEnum("discount_type", ["percentage", "fixed"]);
export const couponAppliesToEnum = pgEnum("coupon_applies_to", ["all", "specific"]);

export const couponsTable = pgTable("coupons", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(),
  creatorId: text("creator_id").references(() => usersTable.id, { onDelete: "cascade" }),
  discountType: discountTypeEnum("discount_type").notNull(),
  discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull(),
  appliesTo: couponAppliesToEnum("applies_to").notNull().default("all"),
  productIds: text("product_ids").array().notNull().default([]),
  usageLimit: integer("usage_limit").notNull().default(0),
  perUserLimit: integer("per_user_limit").notNull().default(1),
  usageCount: integer("usage_count").notNull().default(0),
  minimumPurchase: numeric("minimum_purchase", { precision: 12, scale: 2 }),
  expiresAt: timestamp("expires_at"),
  isPlatformCoupon: boolean("is_platform_coupon").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const couponRedemptionsTable = pgTable("coupon_redemptions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  couponId: text("coupon_id").notNull().references(() => couponsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  orderId: text("order_id"),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCouponSchema = createInsertSchema(couponsTable).omit({ id: true, createdAt: true, usageCount: true });
export type InsertCoupon = z.infer<typeof insertCouponSchema>;
export type Coupon = typeof couponsTable.$inferSelect;
export type CouponRedemption = typeof couponRedemptionsTable.$inferSelect;
