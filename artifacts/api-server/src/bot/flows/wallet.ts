import { InlineKeyboard } from "grammy";
import type { BotContext } from "../types";
import { db, withdrawalsTable, eq, formatETB } from "../db-helpers";
import { getWalletSummary } from "../db-helpers";
import { cleanReply } from "../utils/messaging";

const MIN_WITHDRAWAL = 500;

export async function showWallet(ctx: BotContext) {
  const { wallet, recent } = await getWalletSummary(ctx.session.userId!);
  const lines = recent
    .map((t) => `${t.direction === "credit" ? "+" : "-"}${formatETB(t.amount)} — ${t.description}`)
    .join("\n");
  const text =
    `💰 *Wallet*\n\n` +
    `Available: ${formatETB(wallet.availableBalance)}\n` +
    `Pending: ${formatETB(wallet.pendingBalance)}\n` +
    `Total earned: ${formatETB(wallet.totalEarned)}\n\n` +
    `*Recent activity:*\n${lines || "No transactions yet."}`;
  const kb = new InlineKeyboard().text("💸 Request Withdrawal", "wallet:withdraw");
  await cleanReply(ctx, text, { parse_mode: "Markdown", reply_markup: kb });
}

export async function startWithdrawal(ctx: BotContext) {
  const { wallet } = await getWalletSummary(ctx.session.userId!);
  if (parseFloat(wallet.availableBalance) < MIN_WITHDRAWAL) {
    await cleanReply(ctx, `Minimum withdrawal is ${formatETB(MIN_WITHDRAWAL)}. Your available balance is ${formatETB(wallet.availableBalance)}.`);
    return;
  }
  ctx.session.pending = { kind: "awaiting_withdrawal_amount" };
  await cleanReply(ctx, `💸 How much would you like to withdraw? (Available: ${formatETB(wallet.availableBalance)})`);
}

export async function receiveWithdrawalAmount(ctx: BotContext, amountText: string) {
  const amount = parseFloat(amountText.replace(/[^0-9.]/g, ""));
  const { wallet } = await getWalletSummary(ctx.session.userId!);
  if (Number.isNaN(amount) || amount < MIN_WITHDRAWAL || amount > parseFloat(wallet.availableBalance)) {
    await cleanReply(ctx, `Please send a valid amount between ${formatETB(MIN_WITHDRAWAL)} and ${formatETB(wallet.availableBalance)}.`);
    return;
  }
  ctx.session.pending = { kind: "awaiting_withdrawal_bank", amount };
  await cleanReply(ctx, "Which bank? (e.g. CBE, Bank of Abyssinia, Telebirr)");
}

export async function receiveWithdrawalBank(ctx: BotContext, amount: number, bankName: string) {
  ctx.session.pending = { kind: "awaiting_withdrawal_account", amount, bankName };
  await cleanReply(ctx, "What's the account number / phone number to send it to?");
}

export async function receiveWithdrawalAccount(ctx: BotContext, amount: number, bankName: string, accountNumber: string) {
  const { wallet } = await getWalletSummary(ctx.session.userId!);
  await db.insert(withdrawalsTable).values({
    creatorId: ctx.session.userId!,
    walletId: wallet.id,
    amount: String(amount),
    bankName,
    accountNumber,
    accountName: accountNumber,
    status: "pending",
  });
  ctx.session.pending = { kind: "none" };
  await cleanReply(ctx,
    `✅ Withdrawal request submitted: ${formatETB(amount)} to ${bankName}.\n\nAn admin will review and process it soon.`,
  );
}
