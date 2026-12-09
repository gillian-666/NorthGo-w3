CREATE TABLE IF NOT EXISTS site_menu_items (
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
);

CREATE INDEX IF NOT EXISTS idx_site_menu_items_parent ON site_menu_items (parent_id);
CREATE INDEX IF NOT EXISTS idx_site_menu_items_sort ON site_menu_items (sort_order);
