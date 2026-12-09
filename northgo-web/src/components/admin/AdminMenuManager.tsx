"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MenuKind, SiteMenuItem } from "@/lib/site-menus";

type Draft = {
  id?: string;
  parentId: string;
  kind: MenuKind;
  href: string;
  zh: string;
  en: string;
  ja: string;
  vi: string;
  visible: boolean;
};

const emptyDraft: Draft = {
  parentId: "",
  kind: "link",
  href: "/",
  zh: "",
  en: "",
  ja: "",
  vi: "",
  visible: true,
};

const kindLabel: Record<MenuKind, string> = {
  link: "連結",
  group: "下拉群組",
  button: "按鈕",
};

function draftFrom(item?: SiteMenuItem): Draft {
  if (!item) return emptyDraft;
  return {
    id: item.id,
    parentId: item.parentId || "",
    kind: item.kind,
    href: item.href,
    zh: item.labels["zh-tw"],
    en: item.labels.en,
    ja: item.labels.ja,
    vi: item.labels.vi,
    visible: item.visible,
  };
}

export function AdminMenuManager() {
  const [items, setItems] = useState<SiteMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const response = await fetch("/api/admin/menus");
    const data = (await response.json()) as { items?: SiteMenuItem[]; error?: string };
    if (!response.ok) {
      setError(data.error || "讀取選單失敗");
      setLoading(false);
      return;
    }
    setItems(data.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const groups = useMemo(
    () => items.filter((item) => item.kind === "group"),
    [items],
  );

  const rows = useMemo(() => {
    const roots = items
      .filter((item) => !item.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return roots.flatMap((item) => {
      const children = items
        .filter((child) => child.parentId === item.id)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      return [{ item, depth: 0 }, ...children.map((child) => ({ item: child, depth: 1 }))];
    });
  }, [items]);

  async function saveDraft() {
    if (!draft) return;
    setPending(true);
    setError("");
    setNotice("");
    const payload = {
      parentId: draft.kind === "group" ? null : draft.parentId || null,
      kind: draft.kind,
      href: draft.kind === "group" ? "" : draft.href.trim(),
      visible: draft.visible,
      labels: {
        "zh-tw": draft.zh.trim(),
        en: draft.en.trim(),
        ja: draft.ja.trim(),
        vi: draft.vi.trim(),
      },
    };
    const response = await fetch(
      draft.id ? `/api/admin/menus/${draft.id}` : "/api/admin/menus",
      {
        method: draft.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error || "儲存失敗");
      return;
    }
    setDraft(null);
    setNotice(draft.id ? "已更新選單" : "已新增選單");
    await load();
  }

  async function move(item: SiteMenuItem, direction: -1 | 1) {
    const siblings = items
      .filter((entry) => (entry.parentId || "") === (item.parentId || ""))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const index = siblings.findIndex((entry) => entry.id === item.id);
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;
    const ids = siblings.map((entry) => entry.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    setError("");
    const response = await fetch("/api/admin/menus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parentId: item.parentId, ids }),
    });
    const data = (await response.json()) as { items?: SiteMenuItem[]; error?: string };
    if (!response.ok) {
      setError(data.error || "排序失敗");
      return;
    }
    setItems(data.items || []);
  }

  async function remove(item: SiteMenuItem) {
    const childCount = items.filter((entry) => entry.parentId === item.id).length;
    const message =
      childCount > 0
        ? `刪除「${item.labels["zh-tw"]}」也會一併刪除裡面的 ${childCount} 個項目。`
        : `刪除「${item.labels["zh-tw"]}」？前台將不再顯示這個項目。`;
    if (!window.confirm(message)) return;
    setError("");
    const response = await fetch(`/api/admin/menus/${item.id}`, { method: "DELETE" });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "刪除失敗");
      return;
    }
    setNotice("已刪除選單項目");
    await load();
  }

  async function toggleVisible(item: SiteMenuItem) {
    setError("");
    const response = await fetch(`/api/admin/menus/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visible: !item.visible }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "更新顯示狀態失敗");
      return;
    }
    await load();
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[color:var(--navy-mid)] uppercase">
            Navigation
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[color:var(--navy)] sm:text-3xl">
            選單管理
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--muted-ink)]">
            調整前台頁首與頁尾顯示的項目、名稱、路徑與順序。名稱會依訪客語系顯示。
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNotice("");
            setDraft(emptyDraft);
          }}
          className="rounded-full bg-cyan px-5 py-2.5 text-sm font-bold text-[color:var(--navy-deep)] transition hover:brightness-110"
        >
          新增項目
        </button>
      </div>

      {error ? (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}
      {notice ? (
        <p className="mb-4 rounded-xl bg-cyan/15 px-4 py-3 text-sm text-[color:var(--navy)]">
          {notice}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[color:var(--navy)]/8 bg-white shadow-[0_10px_30px_rgba(6,36,69,0.05)]">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[color:var(--surface-soft)] text-[color:var(--muted-ink)]">
            <tr>
              <th className="px-4 py-3 font-semibold">名稱</th>
              <th className="px-4 py-3 font-semibold">類型</th>
              <th className="px-4 py-3 font-semibold">路徑</th>
              <th className="px-4 py-3 font-semibold">顯示</th>
              <th className="px-4 py-3 font-semibold">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-[color:var(--muted-ink)]">
                  載入選單…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-[color:var(--muted-ink)]">
                  還沒有選單項目。
                </td>
              </tr>
            ) : (
              rows.map(({ item, depth }) => (
                <tr key={item.id} className="border-t border-[color:var(--navy)]/8">
                  <td className="px-4 py-3 font-medium text-[color:var(--navy)]">
                    <span style={{ paddingLeft: depth ? 20 : 0 }}>{item.labels["zh-tw"]}</span>
                  </td>
                  <td className="px-4 py-3 text-[color:var(--muted-ink)]">{kindLabel[item.kind]}</td>
                  <td className="px-4 py-3 text-[color:var(--muted-ink)]">{item.href || "—"}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void toggleVisible(item)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        item.visible
                          ? "bg-cyan/20 text-[color:var(--navy)]"
                          : "bg-[color:var(--surface-soft)] text-[color:var(--muted-ink)]"
                      }`}
                    >
                      {item.visible ? "顯示中" : "已隱藏"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void move(item, -1)}
                        className="rounded-full border border-[color:var(--navy)]/15 px-3 py-1 text-xs font-semibold text-[color:var(--navy)]"
                      >
                        上移
                      </button>
                      <button
                        type="button"
                        onClick={() => void move(item, 1)}
                        className="rounded-full border border-[color:var(--navy)]/15 px-3 py-1 text-xs font-semibold text-[color:var(--navy)]"
                      >
                        下移
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotice("");
                          setDraft(draftFrom(item));
                        }}
                        className="rounded-full bg-[color:var(--navy)] px-3 py-1 text-xs font-semibold text-white"
                      >
                        編輯
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(item)}
                        className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700"
                      >
                        刪除
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {draft ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--navy-deep)]/45 p-4">
          <form
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onSubmit={(event) => {
              event.preventDefault();
              void saveDraft();
            }}
          >
            <h2 className="font-display text-xl font-bold text-[color:var(--navy)]">
              {draft.id ? "編輯選單" : "新增選單"}
            </h2>
            <div className="mt-4 grid gap-3">
              <label className="text-sm font-medium text-[color:var(--navy)]">
                繁中名稱
                <input
                  required
                  value={draft.zh}
                  onChange={(event) => setDraft({ ...draft, zh: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                />
              </label>
              <label className="text-sm font-medium text-[color:var(--navy)]">
                English
                <input
                  value={draft.en}
                  onChange={(event) => setDraft({ ...draft, en: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                />
              </label>
              <label className="text-sm font-medium text-[color:var(--navy)]">
                日本語
                <input
                  value={draft.ja}
                  onChange={(event) => setDraft({ ...draft, ja: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                />
              </label>
              <label className="text-sm font-medium text-[color:var(--navy)]">
                Tiếng Việt
                <input
                  value={draft.vi}
                  onChange={(event) => setDraft({ ...draft, vi: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                />
              </label>
              <label className="text-sm font-medium text-[color:var(--navy)]">
                類型
                <select
                  value={draft.kind}
                  onChange={(event) =>
                    setDraft({ ...draft, kind: event.target.value as MenuKind })
                  }
                  className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                >
                  <option value="link">連結</option>
                  <option value="group">下拉群組</option>
                  <option value="button">按鈕</option>
                </select>
              </label>
              {draft.kind === "group" ? null : (
                <>
                  <label className="text-sm font-medium text-[color:var(--navy)]">
                    上層
                    <select
                      value={draft.parentId}
                      onChange={(event) => setDraft({ ...draft, parentId: event.target.value })}
                      className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                    >
                      <option value="">最上層</option>
                      {groups
                        .filter((group) => group.id !== draft.id)
                        .map((group) => (
                          <option key={group.id} value={group.id}>
                            {group.labels["zh-tw"]}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium text-[color:var(--navy)]">
                    路徑
                    <input
                      required
                      value={draft.href}
                      onChange={(event) => setDraft({ ...draft, href: event.target.value })}
                      placeholder="/about"
                      className="mt-1 w-full rounded-xl border border-[color:var(--navy)]/15 px-3 py-2"
                    />
                  </label>
                </>
              )}
              <label className="flex items-center gap-2 text-sm font-medium text-[color:var(--navy)]">
                <input
                  type="checkbox"
                  checked={draft.visible}
                  onChange={(event) => setDraft({ ...draft, visible: event.target.checked })}
                />
                在前台顯示
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-full border border-[color:var(--navy)]/15 px-4 py-2 text-sm font-semibold text-[color:var(--navy)]"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={pending}
                className="rounded-full bg-cyan px-5 py-2 text-sm font-bold text-[color:var(--navy-deep)] disabled:opacity-60"
              >
                {pending ? "儲存中…" : "儲存"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
