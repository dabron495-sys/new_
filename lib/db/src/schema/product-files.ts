import { pgTable, text, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";

export const productFilesTable = pgTable("product_files", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  productId: text("product_id").notNull().references(() => productsTable.id, { onDelete: "cascade" }),
  // Telegram file_id stored as file reference (same pattern as rest of app)
  fileReference: text("file_reference").notNull(),
  originalFilename: text("original_filename"),
  fileSize: bigint("file_size", { mode: "number" }),
  displayName: text("display_name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProductFileSchema = createInsertSchema(productFilesTable).omit({ id: true, createdAt: true });
export type InsertProductFile = z.infer<typeof insertProductFileSchema>;
export type ProductFile = typeof productFilesTable.$inferSelect;
