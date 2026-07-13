import { pgTable, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const reportReasonEnum = pgEnum("report_reason", ["copyright", "inappropriate", "fraud", "spam", "harassment", "other"]);
export const moderationStatusEnum = pgEnum("moderation_status", ["pending", "reviewed", "dismissed", "removed"]);

export const reportsTable = pgTable("reports", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contentType: text("content_type").notNull(),
  contentId: text("content_id").notNull(),
  reporterId: text("reporter_id").notNull().references(() => usersTable.id),
  reason: reportReasonEnum("reason").notNull(),
  notes: text("notes"),
  status: moderationStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const livestreamsTable = pgTable("livestreams", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  creatorId: text("creator_id").notNull().references(() => usersTable.id),
  title: text("title"),
  visibility: text("visibility").notNull().default("public"),
  status: text("status").notNull().default("active"),
  viewerCount: integer("viewer_count").notNull().default(0),
  duration: integer("duration").notNull().default(0),
  streamUrl: text("stream_url"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  endedAt: timestamp("ended_at"),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({ id: true, createdAt: true });
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;
