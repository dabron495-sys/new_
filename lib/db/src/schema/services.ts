import { pgTable, text, integer, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const serviceStatusEnum = pgEnum("service_status", ["draft", "published", "paused", "archived", "suspended"]);
export const serviceRequestStatusEnum = pgEnum("service_request_status", ["pending", "in_progress", "delivered", "revision_requested", "completed", "declined", "cancelled", "disputed", "expired"]);

export const servicesTable = pgTable("services", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  description: text("description").notNull(),
  requirements: text("requirements").notNull().default(""),
  thumbnailUrl: text("thumbnail_url"),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  deliveryDays: integer("delivery_days").notNull().default(3),
  category: text("category").notNull(),
  status: serviceStatusEnum("status").notNull().default("draft"),
  avgRating: numeric("avg_rating", { precision: 3, scale: 2 }).notNull().default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  creatorId: text("creator_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const serviceRequestsTable = pgTable("service_requests", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  serviceId: text("service_id").notNull().references(() => servicesTable.id),
  buyerId: text("buyer_id").notNull().references(() => usersTable.id),
  creatorId: text("creator_id").notNull().references(() => usersTable.id),
  brief: text("brief").notNull(),
  referenceUrls: text("reference_urls").array().notNull().default([]),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  status: serviceRequestStatusEnum("status").notNull().default("pending"),
  deliveryDeadline: timestamp("delivery_deadline"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertServiceSchema = createInsertSchema(servicesTable).omit({ id: true, createdAt: true, updatedAt: true, avgRating: true, reviewCount: true });
export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof servicesTable.$inferSelect;
