import { Keyboard, InlineKeyboard } from "grammy";

// ── Persistent reply keyboards ──────────────────────────────────────────────

export const buyerMainMenu = new Keyboard()
  .text("🔍 Explore").text("📚 My Library").row()
  .text("💬 Messages").text("🔔 Notifications").row()
  .text("👤 Profile").text("⚙️ Settings").row()
  .text("🏪 Become Creator")
  .resized();

export const creatorMainMenu = new Keyboard()
  .text("🔍 Explore").text("📚 My Library").row()
  .text("💬 Messages").text("🔔 Notifications").row()
  .text("👤 Profile").text("⚙️ Settings").row()
  .text("🏪 My Store").text("💰 Wallet").row()
  .text("📊 Analytics").text("✍️ Create Post").row()
  .text("📋 Service Requests").text("📡 Livestream")
  .resized();

export function mainMenuFor(role: string): Keyboard {
  return role === "creator" || role === "admin" ? creatorMainMenu : buyerMainMenu;
}

// ── Inline keyboards ─────────────────────────────────────────────────────────

export function backMenuRow(kb: InlineKeyboard, backData?: string): InlineKeyboard {
  if (backData) kb.text("⬅️ Back", backData);
  kb.text("🏠 Menu", "menu:home");
  return kb;
}

export function menuOnly(): InlineKeyboard {
  return new InlineKeyboard().text("🏠 Menu", "menu:home");
}

export function explorePickKind(): InlineKeyboard {
  return new InlineKeyboard()
    .text("📦 Products", "explore:products:1").row()
    .text("🛠️ Services", "explore:services:1").row()
    .text("🏷️ Categories", "explore:categories").row()
    .text("🏠 Menu", "menu:home");
}

export function paginated(kb: InlineKeyboard, prefix: string, page: number, hasMore: boolean, backData: string): InlineKeyboard {
  const row: [string, string][] = [];
  if (page > 1) row.push(["⬅️ Prev", `${prefix}:${page - 1}`]);
  if (hasMore) row.push(["Next ➡️", `${prefix}:${page + 1}`]);
  if (row.length) {
    for (const [label, data] of row) kb.text(label, data);
    kb.row();
  }
  return backMenuRow(kb, backData);
}
