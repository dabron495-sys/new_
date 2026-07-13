import { pgTable, text, timestamp, numeric, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const orderTypeEnum = pgEnum("order_type", ["product", "service", "subscription", "verification"]);
export const orderStatusEnum = pgEnum("order_status", [
  "initiated",
  "waiting_for_payment",
  "payment_sent",
  "waiting_for_verification",
  "matching",
  "awaiting_approval",
  "completed",
  "rejected",
  "cancelled",
  "expired",
]);

export const ordersTable = pgTable("orders", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  type: orderTypeEnum("type").notNull(),
  itemId: text("item_id").notNull(),
  itemTitle: text("item_title").notNull(),
  buyerId: text("buyer_id").notNull().references(() => usersTable.id),
  sellerId: text("seller_id").references(() => usersTable.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  fee: numeric("fee", { precision: 12, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  reference: text("reference").notNull().unique(),
  status: orderStatusEnum("status").notNull().default("initiated"),
  telebirrPhone: text("telebirr_phone").notNull().default("251911000000"),
  cbeAccount: text("cbe_account").notNull().default("1000000000000"),
  proofScreenshotUrl: text("proof_screenshot_url"),
  transactionId: text("transaction_id"),
  smsTransactionId: text("sms_transaction_id"),
  smsAmount: numeric("sms_amount", { precision: 12, scale: 2 }),
  smsReference: text("sms_reference"),
  matchScore: integer("match_score"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;
