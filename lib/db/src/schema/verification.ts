import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const verificationStatusEnum = pgEnum("verification_status", ["pending", "approved", "rejected", "payment_pending"]);

export const verificationApplicationsTable = pgTable("verification_applications", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  status: verificationStatusEnum("status").notNull().default("pending"),
  profilePhotoUrl: text("profile_photo_url").notNull(),
  selfiePhotoUrl: text("selfie_photo_url").notNull(),
  paymentProof: text("payment_proof"),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

export const insertVerificationSchema = createInsertSchema(verificationApplicationsTable).omit({ id: true, createdAt: true });
export type InsertVerification = z.infer<typeof insertVerificationSchema>;
export type VerificationApplication = typeof verificationApplicationsTable.$inferSelect;
