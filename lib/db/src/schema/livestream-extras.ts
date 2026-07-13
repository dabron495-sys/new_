import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { livestreamsTable } from "./reports";

export const liveStreamViewersTable = pgTable("livestream_viewers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  streamId: text("stream_id").notNull().references(() => livestreamsTable.id, { onDelete: "cascade" }),
  viewerId: text("viewer_id").notNull().references(() => usersTable.id),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
  leftAt: timestamp("left_at"),
});

export const liveChatMessagesTable = pgTable("live_chat_messages", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  streamId: text("stream_id").notNull().references(() => livestreamsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => usersTable.id),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type LiveStreamViewer = typeof liveStreamViewersTable.$inferSelect;
export type LiveChatMessage = typeof liveChatMessagesTable.$inferSelect;
