import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const disputeStatusEnum = pgEnum("dispute_status", [
  "open",
  "creator_responded",
  "under_review",
  "resolved_buyer_wins",
  "resolved_creator_wins",
  "resolved_compromise",
  "withdrawn",
  "escalated",
]);

export const disputeCategoryEnum = pgEnum("dispute_category", [
  "product_not_as_described",
  "product_corrupted",
  "product_plagiarized",
  "service_not_delivered",
  "service_quality",
  "creator_unresponsive",
  "fraudulent",
  "other",
]);

export const appealStatusEnum = pgEnum("appeal_status", ["pending", "granted", "denied"]);
export const appealDecisionTypeEnum = pgEnum("appeal_decision_type", ["suspension", "ban", "content_removal", "dispute"]);

export const disputesTable = pgTable("disputes", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  buyerId: text("buyer_id").notNull().references(() => usersTable.id),
  creatorId: text("creator_id").notNull().references(() => usersTable.id),
  orderId: text("order_id").notNull(),
  category: disputeCategoryEnum("category").notNull(),
  description: text("description").notNull(),
  evidence: text("evidence").array().notNull().default([]),
  status: disputeStatusEnum("status").notNull().default("open"),
  buyerResponse: text("buyer_response"),
  creatorResponse: text("creator_response"),
  resolution: text("resolution"),
  resolvedBy: text("resolved_by").references(() => usersTable.id),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const appealsTable = pgTable("appeals", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => usersTable.id),
  decisionType: appealDecisionTypeEnum("decision_type").notNull(),
  decisionReferenceId: text("decision_reference_id").notNull(),
  reason: text("reason").notNull(),
  evidence: text("evidence").array().notNull().default([]),
  status: appealStatusEnum("status").notNull().default("pending"),
  reviewedBy: text("reviewed_by").references(() => usersTable.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertDisputeSchema = createInsertSchema(disputesTable).omit({ id: true, createdAt: true, updatedAt: true, status: true });
export type InsertDispute = z.infer<typeof insertDisputeSchema>;
export type Dispute = typeof disputesTable.$inferSelect;
export type Appeal = typeof appealsTable.$inferSelect;
