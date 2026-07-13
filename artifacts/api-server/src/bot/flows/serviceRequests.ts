import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, serviceRequestsTable, servicesTable, usersTable, eq, or, desc, createNotification, formatETB } from "../db-helpers";
import { cleanReply, cleanEdit } from "../utils/messaging";

export async function startServiceRequest(ctx: BotContext, serviceId: string) {
  ctx.session.pending = { kind: "awaiting_service_request_brief", serviceId };
  await cleanReply(ctx, "📝 Describe what you need done. Include any details the creator should know.");
}

export async function receiveServiceRequestBrief(ctx: BotContext, serviceId: string, brief: string) {
  const service = await db.query.servicesTable.findFirst({ where: eq(servicesTable.id, serviceId) });
  if (!service) return;
  const [request] = await db
    .insert(serviceRequestsTable)
    .values({
      serviceId,
      buyerId: ctx.session.userId!,
      creatorId: service.creatorId,
      brief,
      price: service.price,
      status: "pending",
    })
    .returning();
  ctx.session.pending = { kind: "none" };
  await createNotification(
    service.creatorId,
    "service_request",
    "New service request",
    `A buyer requested "${service.title}".`,
    request.id,
    "service_request",
  );
  await cleanReply(ctx,
    `✅ Request sent to the creator! You'll be notified once they accept and share payment instructions.`,
  );
}

export async function showServiceRequestsInbox(ctx: BotContext) {
  const requests = await db.query.serviceRequestsTable.findMany({
    where: eq(serviceRequestsTable.creatorId, ctx.session.userId!),
    orderBy: desc(serviceRequestsTable.createdAt),
    limit: 10,
  });
  if (requests.length === 0) {
    await cleanReply(ctx, "📋 *Service Requests*\n\nNo requests yet.", { parse_mode: "Markdown" });
    return;
  }
  const kb = new InlineKeyboard();
  for (const r of requests) kb.text(`${r.status} — ${formatETB(r.price)}`, `srview:${r.id}`).row();
  await cleanReply(ctx, "📋 *Service Requests*", { parse_mode: "Markdown", reply_markup: kb });
}

export async function showServiceRequestDetail(ctx: BotContext, requestId: string) {
  const request = await db.query.serviceRequestsTable.findFirst({ where: eq(serviceRequestsTable.id, requestId) });
  if (!request || request.creatorId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Not found" });
    return;
  }
  const buyer = await db.query.usersTable.findFirst({ where: eq(usersTable.id, request.buyerId) });
  const kb = new InlineKeyboard();
  if (request.status === "pending") {
    kb.text("✅ Accept", `sraction:accept:${request.id}`).text("❌ Decline", `sraction:decline:${request.id}`).row();
  }
  const text =
    `📋 *Service Request*\n\nFrom: ${buyer?.displayName}\nBrief: ${request.brief}\n` +
    `Price: ${formatETB(request.price)}\nStatus: ${request.status}`;
  await cleanEdit(ctx, text, { parse_mode: "Markdown", reply_markup: kb.text("🏠 Menu", "menu:home") });
}

export async function actOnServiceRequest(ctx: BotContext, action: "accept" | "decline", requestId: string) {
  const request = await db.query.serviceRequestsTable.findFirst({ where: eq(serviceRequestsTable.id, requestId) });
  if (!request || request.creatorId !== ctx.session.userId) {
    await ctx.answerCallbackQuery({ text: "Not found" });
    return;
  }
  const status = action === "accept" ? "in_progress" : "declined";
  await db.update(serviceRequestsTable).set({ status, updatedAt: new Date() }).where(eq(serviceRequestsTable.id, request.id));
  await createNotification(
    request.buyerId,
    "service_request_update",
    action === "accept" ? "Request accepted" : "Request declined",
    action === "accept" ? "The creator accepted your request and will begin work." : "The creator declined your request.",
    request.id,
    "service_request",
  );
  await ctx.answerCallbackQuery({ text: action === "accept" ? "Accepted" : "Declined" });
  await showServiceRequestDetail(ctx, requestId);
}
