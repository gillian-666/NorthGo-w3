import type { D1Database } from "@cloudflare/workers-types";
import { connection } from "next/server";
import { getD1 } from "@/lib/cloudflare";
import type { Locale } from "@/i18n/routing";

export const menuKinds = ["link", "group", "button"] as const;
export type MenuKind = (typeof menuKinds)[number];

export type MenuLabels = {
  "zh-tw": string;
  en: string;
  ja: string;
  vi: string;
};

export type SiteMenuItem = {
  id: string;
  parentId: string | null;
  kind: MenuKind;
  href: string;
  labels: MenuLabels;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type PublicNavItem = {
  id: string;
  parentId: string | null;
  kind: MenuKind;
  href: string;
  label: string;
  sortOrder: number;
};

export type SiteMenuInput = {
  parentId?: string | null;
  kind?: MenuKind;
  href?: string;
  labels: Partial<MenuLabels> & { "zh-tw": string };
  visible?: boolean;
  sortOrder?: number;
};

type Store = { items: SiteMenuItem[] };

type MenuRow = {
  id: string;
  parent_id: string | null;
  kind: string;
  href: string;
  label_zh: string;
  label_en: string;
  label_ja: string;
  label_vi: string;
  visible: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS site_menu_items (
    id TEXT PRIMARY KEY NOT NULL,
    parent_id TEXT,
    kind TEXT NOT NULL DEFAULT 'link',
    href TEXT NOT NULL DEFAULT '',
    label_zh TEXT NOT NULL,
    label_en TEXT NOT NULL DEFAULT '',
    label_ja TEXT NOT NULL DEFAULT '',
    label_vi TEXT NOT NULL DEFAULT '',
    visible INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_site_menu_items_parent ON site_menu_items (parent_id)`,
  `CREATE INDEX IF NOT EXISTS idx_site_menu_items_sort ON site_menu_items (sort_order)`,
];

function nowIso() {
  return new Date().toISOString();
}

function newId() {
  return `menu_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isKind(value: unknown): value is MenuKind {
  return menuKinds.includes(value as MenuKind);
}

export function isSafeMenuHref(href: string) {
  if (!href) return true;
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  return /^\/[A-Za-z0-9/_#?&=%.-]*$/.test(href);
}

function labelsFrom(input: Partial<MenuLabels> & { "zh-tw"?: string }): MenuLabels {
  const zh = (input["zh-tw"] || "").trim();
  return {
    "zh-tw": zh,
    en: (input.en || zh).trim(),
    ja: (input.ja || zh).trim(),
    vi: (input.vi || zh).trim(),
  };
}

function defaultItems(createdAt = nowIso()): SiteMenuItem[] {
  const item = (
    id: string,
    sortOrder: number,
    kind: MenuKind,
    href: string,
    labels: MenuLabels,
    parentId: string | null = null,
  ): SiteMenuItem => ({
    id,
    parentId,
    kind,
    href,
    labels,
    visible: true,
    sortOrder,
    createdAt,
    updatedAt: createdAt,
  });

  return [
    item("services", 10, "group", "", {
      "zh-tw": "服務",
      en: "Services",
      ja: "サービス",
      vi: "Dịch vụ",
    }),
    item(
      "svc-freight",
      11,
      "link",
      "/services/freight-logistics",
      {
        "zh-tw": "貨運物流",
        en: "Freight Logistics",
        ja: "フレイト物流",
        vi: "Vận tải hàng hóa",
      },
      "services",
    ),
    item(
      "svc-project",
      12,
      "link",
      "/services/project-logistics",
      {
        "zh-tw": "專案物流",
        en: "Project Logistics",
        ja: "プロジェクト物流",
        vi: "Logistics dự án",
      },
      "services",
    ),
    item(
      "svc-warehouse",
      13,
      "link",
      "/services/warehouse-logistics",
      {
        "zh-tw": "倉儲物流",
        en: "Warehouse Logistics",
        ja: "倉庫物流",
        vi: "Kho bãi",
      },
      "services",
    ),
    item(
      "svc-shipping",
      14,
      "link",
      "/services/shipping-agency",
      {
        "zh-tw": "船務代理",
        en: "Shipping Agency",
        ja: "シップエージェント",
        vi: "Đại lý hàng hải",
      },
      "services",
    ),
    item("about", 20, "link", "/about", {
      "zh-tw": "關於我們",
      en: "About",
      ja: "会社概要",
      vi: "Giới thiệu",
    }),
    item("locations", 30, "link", "/locations", {
      "zh-tw": "據點",
      en: "Locations",
      ja: "拠点",
      vi: "Địa điểm",
    }),
    item("news", 40, "link", "/news", {
      "zh-tw": "最新消息",
      en: "News",
      ja: "ニュース",
      vi: "Tin tức",
    }),
    item("contact", 50, "link", "/contact", {
      "zh-tw": "聯絡我們",
      en: "Contact",
      ja: "お問い合わせ",
      vi: "Liên hệ",
    }),
    item("enquire", 60, "button", "/contact#enquiry", {
      "zh-tw": "立即詢價",
      en: "Enquire now",
      ja: "お問い合わせ",
      vi: "Gửi yêu cầu",
    }),
  ];
}

function normalize(item: Partial<SiteMenuItem> & Pick<SiteMenuItem, "id">): SiteMenuItem {
  const createdAt = item.createdAt || nowIso();
  const labels = labelsFrom(item.labels || { "zh-tw": "" });
  return {
    id: item.id,
    parentId: item.parentId || null,
    kind: isKind(item.kind) ? item.kind : "link",
    href: (item.href || "").trim(),
    labels,
    visible: item.visible !== false,
    sortOrder: Number.isFinite(item.sortOrder) ? Number(item.sortOrder) : 0,
    createdAt,
    updatedAt: item.updatedAt || createdAt,
  };
}

function rowToItem(row: MenuRow): SiteMenuItem {
  return normalize({
    id: row.id,
    parentId: row.parent_id,
    kind: row.kind as MenuKind,
    href: row.href,
    labels: {
      "zh-tw": row.label_zh,
      en: row.label_en,
      ja: row.label_ja,
      vi: row.label_vi,
    },
    visible: row.visible !== 0,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

function sortItems(items: SiteMenuItem[]) {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}

function labelFor(item: SiteMenuItem, locale: Locale) {
  return item.labels[locale] || item.labels["zh-tw"] || item.labels.en;
}

export function toPublicNav(items: SiteMenuItem[], locale: Locale): PublicNavItem[] {
  return sortItems(items)
    .filter((item) => item.visible && item.labels["zh-tw"])
    .map((item) => ({
      id: item.id,
      parentId: item.parentId,
      kind: item.kind,
      href: item.href,
      label: labelFor(item, locale),
      sortOrder: item.sortOrder,
    }));
}

async function filePaths() {
  const path = await import("node:path");
  const dataDir = path.join(process.cwd(), "data");
  return { dataDir, dataFile: path.join(dataDir, "site-menus.json") };
}

async function readStore(): Promise<Store> {
  try {
    const { readFile } = await import("node:fs/promises");
    const { dataFile } = await filePaths();
    const raw = await readFile(/*turbopackIgnore: true*/ dataFile, "utf8");
    const parsed = JSON.parse(raw) as Store;
    const items = Array.isArray(parsed.items)
      ? parsed.items.map((item) => normalize(item))
      : [];
    return { items };
  } catch {
    return { items: [] };
  }
}

async function writeStore(store: Store) {
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { dataDir, dataFile } = await filePaths();
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

async function ensureD1(db: D1Database) {
  for (const sql of schemaStatements) {
    await db.prepare(sql).run();
  }
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM site_menu_items`)
    .first<{ n: number }>();
  if ((row?.n ?? 0) > 0) return;
  for (const item of defaultItems()) {
    await insertD1(db, item);
  }
}

async function listFromD1(db: D1Database) {
  await ensureD1(db);
  const { results } = await db
    .prepare(`SELECT * FROM site_menu_items ORDER BY sort_order ASC, id ASC`)
    .all<MenuRow>();
  return (results || []).map(rowToItem);
}

async function insertD1(db: D1Database, item: SiteMenuItem) {
  await db
    .prepare(
      `INSERT INTO site_menu_items (
        id, parent_id, kind, href, label_zh, label_en, label_ja, label_vi,
        visible, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      item.id,
      item.parentId,
      item.kind,
      item.href,
      item.labels["zh-tw"],
      item.labels.en,
      item.labels.ja,
      item.labels.vi,
      item.visible ? 1 : 0,
      item.sortOrder,
      item.createdAt,
      item.updatedAt,
    )
    .run();
}

async function updateD1(db: D1Database, item: SiteMenuItem) {
  await db
    .prepare(
      `UPDATE site_menu_items SET
        parent_id = ?, kind = ?, href = ?, label_zh = ?, label_en = ?,
        label_ja = ?, label_vi = ?, visible = ?, sort_order = ?, updated_at = ?
      WHERE id = ?`,
    )
    .bind(
      item.parentId,
      item.kind,
      item.href,
      item.labels["zh-tw"],
      item.labels.en,
      item.labels.ja,
      item.labels.vi,
      item.visible ? 1 : 0,
      item.sortOrder,
      item.updatedAt,
      item.id,
    )
    .run();
}

async function deleteD1(db: D1Database, ids: string[]) {
  for (const id of ids) {
    await db.prepare(`DELETE FROM site_menu_items WHERE id = ?`).bind(id).run();
  }
}

function isReadonlyError(error: unknown) {
  return error instanceof Error && error.message.includes("SQLITE_READONLY");
}

async function usingD1() {
  const db = await getD1();
  if (!db) return null;
  try {
    await ensureD1(db);
    return db;
  } catch (error) {
    if (isReadonlyError(error)) return null;
    throw error;
  }
}

async function readOrSeedFile() {
  const store = await readStore();
  if (store.items.length > 0) return sortItems(store.items);
  const seeded = defaultItems();
  await writeStore({ items: seeded });
  return seeded;
}

async function listAll() {
  const db = await usingD1();
  if (db) return listFromD1(db);
  return readOrSeedFile();
}

function validateShape(items: SiteMenuItem[], item: SiteMenuItem, ignoreId?: string) {
  if (!item.labels["zh-tw"]) return "請填寫繁中名稱";
  if (!isSafeMenuHref(item.href)) return "路徑需以 / 開頭，例如 /about";
  if (item.kind !== "group" && !item.href) return "請填寫路徑";
  if (item.kind === "group" && item.parentId) return "下拉群組只能放在最上層";
  if (item.parentId) {
    if (item.parentId === item.id) return "不能把自己設成上層";
    const parent = items.find((entry) => entry.id === item.parentId);
    if (!parent || parent.kind !== "group" || parent.id === ignoreId) {
      return "上層必須是下拉群組";
    }
  }
  return null;
}

export async function listSiteMenus() {
  return listAll();
}

export async function listPublicMenu(locale: Locale) {
  await connection();
  try {
    return toPublicNav(await listAll(), locale);
  } catch {
    return toPublicNav(defaultItems(), locale);
  }
}

export async function createSiteMenu(input: SiteMenuInput) {
  const items = await listAll();
  const createdAt = nowIso();
  const maxOrder = items.reduce((max, item) => Math.max(max, item.sortOrder), 0);
  const item = normalize({
    id: newId(),
    parentId: input.parentId ?? null,
    kind: input.kind,
    href: input.href,
    labels: labelsFrom(input.labels),
    visible: input.visible,
    sortOrder: input.sortOrder ?? maxOrder + 10,
    createdAt,
    updatedAt: createdAt,
  });
  const error = validateShape(items, item);
  if (error) throw new Error(error);

  const db = await usingD1();
  if (db) {
    await insertD1(db, item);
    return item;
  }
  await writeStore({ items: [...items, item] });
  return item;
}

export async function updateSiteMenu(id: string, input: Partial<SiteMenuInput>) {
  const items = await listAll();
  const current = items.find((item) => item.id === id);
  if (!current) return null;
  const next = normalize({
    ...current,
    parentId: input.parentId === undefined ? current.parentId : input.parentId,
    kind: input.kind ?? current.kind,
    href: input.href === undefined ? current.href : input.href,
    labels: input.labels ? labelsFrom({ ...current.labels, ...input.labels }) : current.labels,
    visible: input.visible === undefined ? current.visible : input.visible,
    sortOrder: input.sortOrder === undefined ? current.sortOrder : input.sortOrder,
    updatedAt: nowIso(),
  });
  if (current.kind === "group" && next.kind !== "group") {
    const hasChildren = items.some((item) => item.parentId === id);
    if (hasChildren) throw new Error("請先移走或刪除這個群組裡的項目");
  }
  const error = validateShape(items, next, id);
  if (error) throw new Error(error);

  const db = await usingD1();
  if (db) {
    await updateD1(db, next);
    return next;
  }
  await writeStore({
    items: items.map((item) => (item.id === id ? next : item)),
  });
  return next;
}

export async function deleteSiteMenu(id: string) {
  const items = await listAll();
  const current = items.find((item) => item.id === id);
  if (!current) return false;
  const ids = [id, ...items.filter((item) => item.parentId === id).map((item) => item.id)];
  const db = await usingD1();
  if (db) {
    await deleteD1(db, ids);
    return true;
  }
  await writeStore({ items: items.filter((item) => !ids.includes(item.id)) });
  return true;
}

export async function reorderSiteMenus(parentId: string | null, ids: string[]) {
  const items = await listAll();
  const siblings = items.filter((item) => (item.parentId || null) === (parentId || null));
  if (siblings.length !== ids.length || siblings.some((item) => !ids.includes(item.id))) {
    throw new Error("排序項目與目前選單不一致");
  }
  const order = new Map(ids.map((id, index) => [id, (index + 1) * 10]));
  const next = items.map((item) =>
    order.has(item.id)
      ? { ...item, sortOrder: order.get(item.id) || item.sortOrder, updatedAt: nowIso() }
      : item,
  );
  const db = await usingD1();
  if (db) {
    for (const item of next) {
      if (order.has(item.id)) await updateD1(db, item);
    }
    return sortItems(next);
  }
  await writeStore({ items: next });
  return sortItems(next);
}
