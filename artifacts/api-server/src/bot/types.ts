import type { Context, SessionFlavor } from "grammy";

export type PendingAction =
  | { kind: "none" }
  | { kind: "awaiting_username" }
  | { kind: "awaiting_search"; scope: "products" | "services" | "creators" }
  | { kind: "awaiting_message_text"; conversationId: string; toUserId: string }
  | { kind: "awaiting_txn_id"; orderId: string }
  | { kind: "awaiting_payment_screenshot"; orderId: string }
  | { kind: "awaiting_product_title" }
  | { kind: "awaiting_product_description"; title: string }
  | { kind: "awaiting_product_price"; title: string; description: string }
  | { kind: "awaiting_product_category"; title: string; description: string; price: number }
  | { kind: "awaiting_product_file"; productId: string }
  | { kind: "awaiting_post_content" }
  | { kind: "awaiting_post_media"; content: string }
  | { kind: "awaiting_post_visibility"; content: string }
  | { kind: "awaiting_service_request_brief"; serviceId: string }
  | { kind: "awaiting_service_delivery_file"; requestId: string }
  | { kind: "awaiting_service_delivery_message"; requestId: string }
  | { kind: "awaiting_withdrawal_amount" }
  | { kind: "awaiting_withdrawal_bank"; amount: number }
  | { kind: "awaiting_withdrawal_account"; amount: number; bankName: string }
  | { kind: "awaiting_livestream_title" }
  | { kind: "awaiting_livestream_link"; title: string }
  | { kind: "awaiting_verification_selfie" }
  | { kind: "awaiting_verification_photo" }
  | { kind: "awaiting_review_text"; orderId: string; itemType: string; itemId: string }
  | { kind: "awaiting_review_rating"; orderId: string; itemType: string; itemId: string; text: string }
  | { kind: "awaiting_report_reason"; targetType: string; targetId: string }
  | { kind: "awaiting_coupon_code"; orderId: string };

export interface SessionData {
  userId: string | null;
  role: string | null;
  pending: PendingAction;
  /** Track the last bot message ID so we can delete it before sending a new screen */
  lastBotMessageId: number | null;
}

export type BotContext = Context & SessionFlavor<SessionData>;

export function initialSession(): SessionData {
  return { userId: null, role: null, pending: { kind: "none" }, lastBotMessageId: null };
}
