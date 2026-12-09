"use client";

import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  AdminRole,
  AdminUserPublic,
  AdminUserStatus,
  AvatarKey,
} from "@/lib/admin-users";

const adminRoleList: AdminRole[] = ["owner", "admin", "editor", "sales"];

const ROLE_LABELS: Record<AdminRole, string> = {
  owner: "擁有者",
  admin: "管理員",
  editor: "客服",
  sales: "業務",
};

const ROLE_HINT: Record<AdminRole, string> = {
  owner: "可管理所有帳號，包含其他擁有者",
  admin: "可新增與管理管理員、客服、業務",
  editor: "可更新自己的名稱、Email、頭像與密碼，不得修改其他成員，也不得新增管理者",
  sales: "可更新自己的名稱、Email、頭像與密碼，不得修改其他成員，也不得新增管理者",
};

const ROLE_COVER: Record<AdminRole, string> = {
  owner: "/brand/globe-marble.jpg",
  admin: "/brand/globe-light-ocean.jpg",
  editor: "/brand/globe-night.jpg",
  sales: "/brand/globe-sphere.png",
};

const STATUS_LABELS: Record<AdminUserStatus, string> = {
  active: "啟用",
  disabled: "停用",
};

const ROLE_BADGE: Record<AdminRole, string> = {
  owner: "bg-cyan/20 text-[color:var(--navy)]",
  admin: "bg-violet-100 text-violet-700",
  editor: "bg-orange-100 text-orange-700",
  sales: "bg-teal-50 text-teal-700",
};

const EDIT_BUTTON: Record<AdminRole, string> = {
  owner: "bg-[#8f9d4b] hover:brightness-95",
  admin: "bg-[#8f9d4b] hover:brightness-95",
  editor: "bg-[#e08a3c] hover:brightness-95",
  sales: "bg-[#8f9d4b] hover:brightness-95",
};

const AVATARS: Record<AvatarKey, { label: string; image: string }> = {
  navy: { label: "夜航", image: "/brand/globe-night.jpg" },
  cyan: { label: "青海", image: "/brand/globe-light-ocean.jpg" },
  ocean: { label: "遠洋", image: "/brand/globe-light-ocean-v2.jpg" },
  slate: { label: "大理石", image: "/brand/globe-marble.jpg" },
  teal: { label: "貨運", image: "/brand/freight-logistics-hero.jpg" },
  sky: { label: "地球", image: "/brand/globe-sphere.png" },
};

const fieldClass =
  "mt-1.5 w-full rounded-lg border border-[color:var(--navy)]/12 bg-white px-3 py-2 text-sm text-[color:var(--text-ink)] outline-none transition focus:border-[color:var(--navy-mid)]";

const pillField =
  "mt-1.5 w-full rounded-full border border-[color:var(--navy)]/12 bg-white px-4 py-2 text-sm text-[color:var(--text-ink)] outline-none transition focus:border-[color:var(--navy-mid)]";

const PAGE_SIZES = [10, 20, 50] as const;

const btnSecondary =
  "rounded-full border border-[color:var(--navy)]/12 bg-white px-4 py-2 text-sm font-medium text-[color:var(--navy)]/80 transition hover:border-[color:var(--navy)]/30 hover:text-[color:var(--navy)] disabled:opacity-50";

const btnPrimary =
  "rounded-full bg-[color:var(--navy)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[color:var(--navy-mid)] disabled:opacity-50";

type Actor = {
  id?: string;
  username?: string;
  role?: AdminRole;
};

type Props = {
  initialItems: AdminUserPublic[];
  actor: Actor;
  selfOnly?: boolean;
};

type Draft = {
  username: string;
  displayName: string;
  email: string;
  role: AdminRole;
  status: AdminUserStatus;
  password: string;
  avatarKey: AvatarKey;
};

type Dialog =
  | { kind: "create" }
  | { kind: "edit"; user: AdminUserPublic }
  | { kind: "delete"; user: AdminUserPublic };

function formatDateTime(value?: string) {
  if (!value) return "尚未登入";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hours = date.getHours();
  const period = hours < 12 ? "上午" : "下午";
  const hh = String(hours % 12 || 12).padStart(2, "0");
  const mi = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${yyyy}/${mm}/${dd} ${period}${hh}:${mi}:${ss}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

function emptyDraft(role: AdminRole = "editor"): Draft {
  return {
    username: "",
    displayName: "",
    email: "",
    role,
    status: "active",
    password: "",
    avatarKey: "cyan",
  };
}

function draftFromUser(user: AdminUserPublic): Draft {
  return {
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    status: user.status,
    password: "",
    avatarKey: user.avatarKey,
  };
}

function isPersonalRole(role: AdminRole | undefined) {
  return role === "editor" || role === "sales";
}

function canEditUser(actor: Actor, user: AdminUserPublic) {
  if (actor.role === "owner") return true;
  if (actor.role === "admin") return user.role !== "owner";
  if (isPersonalRole(actor.role)) {
    return actor.id === user.id || actor.username === user.username;
  }
  return false;
}

function canManageAccount(actor: Actor, user: AdminUserPublic) {
  if (actor.role === "owner") return true;
  if (actor.role === "admin") return user.role !== "owner";
  return false;
}

function Portrait({
  avatarKey,
  name,
  className,
  plain = false,
}: {
  avatarKey: AvatarKey;
  name: string;
  className?: string;
  plain?: boolean;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full ring-2 ring-white ${className || "h-12 w-12"}`}
    >
      <Image
        src={AVATARS[avatarKey].image}
        alt=""
        fill
        className="object-cover"
        sizes="96px"
      />
      {plain ? null : (
        <>
          <span className="absolute inset-0 bg-[color:var(--navy)]/35" />
          <span className="relative m-auto text-sm font-bold text-white">
            {initials(name)}
          </span>
        </>
      )}
    </span>
  );
}

function RoleMark({ role }: { role: AdminRole }) {
  if (role === "admin" || role === "owner") {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
        <path
          fill="currentColor"
          d="M8 1.4 9.7 5l3.9.4-2.9 2.6.8 3.8L8 10.1 4.5 11.8l.8-3.8L2.4 5.4 6.3 5 8 1.4Z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 8.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2ZM3.2 13.2c.5-2.2 2.4-3.4 4.8-3.4s4.3 1.2 4.8 3.4c.1.4-.2.8-.6.8H3.8c-.4 0-.7-.4-.6-.8Z"
      />
    </svg>
  );
}

export function AdminUserManager({ initialItems, actor, selfOnly = false }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<AdminRole | "all">("all");
  const [statusFilter, setStatusFilter] = useState<AdminUserStatus | "all">(
    "all",
  );
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(20);
  const [page, setPage] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!dialog) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) setDialog(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, busy]);

  const counts = useMemo(() => {
    return {
      total: items.length,
      active: items.filter((user) => user.status === "active").length,
      managers: items.filter(
        (user) => user.role === "owner" || user.role === "admin",
      ).length,
      editors: items.filter((user) => user.role === "editor").length,
      sales: items.filter((user) => user.role === "sales").length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (roleFilter !== "all" && item.role !== roleFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return [item.username, item.displayName, item.email, ROLE_LABELS[item.role]]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [items, query, roleFilter, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, roleFilter, statusFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  function reload() {
    setReloading(true);
    setError(null);
    router.refresh();
    window.setTimeout(() => setReloading(false), 400);
  }

  const assignableRoles = (
    actor.role === "owner"
      ? adminRoleList
      : actor.role === "admin"
        ? adminRoleList.filter((role) => role !== "owner")
        : []
  ) as AdminRole[];
  const canManage = actor.role === "owner" || actor.role === "admin";

  function openCreate() {
    if (!canManage) return;
    setError(null);
    setShowPassword(false);
    setDraft(emptyDraft(actor.role === "owner" ? "editor" : "editor"));
    setDialog({ kind: "create" });
  }

  function openEdit(user: AdminUserPublic) {
    setError(null);
    setShowPassword(false);
    setDraft(draftFromUser(user));
    setDialog({ kind: "edit", user });
  }

  async function createUser(event: FormEvent) {
    event.preventDefault();
    if (!/^[a-zA-Z0-9._-]{3,60}$/.test(draft.username.trim())) {
      setError("帳號需為 3–60 碼，只能使用英數、點、底線或連字號。");
      return;
    }
    if (draft.password.length < 8) {
      setError("初始密碼至少 8 碼。");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = (await res.json().catch(() => ({}))) as {
        item?: AdminUserPublic;
        error?: string;
      };
      if (!res.ok || !json.item) throw new Error(json.error || "新增失敗");
      setItems((prev) => [...prev, json.item!]);
      setDialog(null);
      setNotice(`已建立 ${json.item.displayName}，對方現在可以用自己的帳號登入。`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "新增失敗");
    } finally {
      setBusy(false);
    }
  }

  async function saveUser(event: FormEvent, user: AdminUserPublic) {
    event.preventDefault();
    if (draft.password && draft.password.length < 8) {
      setError("新密碼至少 8 碼，或留空表示不變更。");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: draft.displayName,
          email: draft.email,
          avatarKey: draft.avatarKey,
          password: draft.password,
          ...(isPersonalRole(actor.role)
            ? {}
            : { role: draft.role, status: draft.status }),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        item?: AdminUserPublic;
        error?: string;
      };
      if (!res.ok || !json.item) throw new Error(json.error || "更新失敗");
      setItems((prev) =>
        prev.map((item) => (item.id === user.id ? json.item! : item)),
      );
      setDialog(null);
      setNotice(`已更新 ${json.item.displayName}。`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新失敗");
    } finally {
      setBusy(false);
    }
  }

  async function removeUser(user: AdminUserPublic) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || "刪除失敗");
      }
      setItems((prev) => prev.filter((item) => item.id !== user.id));
      setDialog(null);
      setNotice(`已刪除 ${user.displayName}。`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "刪除失敗");
    } finally {
      setBusy(false);
    }
  }

  const editing = dialog?.kind === "edit" ? dialog.user : null;
  const deleting = dialog?.kind === "delete" ? dialog.user : null;

  return (
    <div className="space-y-6">
      {selfOnly && items[0] ? (
        <section className="rounded-2xl border border-[color:var(--navy)]/8 bg-white p-6 shadow-[0_10px_30px_rgba(6,36,69,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Portrait
                avatarKey={items[0].avatarKey}
                name={items[0].displayName || items[0].username}
                className="h-16 w-16"
              />
              <div>
                <p className="font-display text-xl font-semibold text-[color:var(--navy)]">
                  {items[0].displayName}
                </p>
                <p className="text-sm text-[color:var(--muted-ink)]">@{items[0].username}</p>
              </div>
            </div>
            <button type="button" onClick={() => openEdit(items[0])} className={btnPrimary}>
              編輯我的資料
            </button>
          </div>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[color:var(--muted-ink)]">角色</dt>
              <dd className="mt-1 font-medium text-[color:var(--navy)]">{ROLE_LABELS[items[0].role]}</dd>
            </div>
            <div>
              <dt className="text-[color:var(--muted-ink)]">狀態</dt>
              <dd className="mt-1 font-medium text-[color:var(--navy)]">{STATUS_LABELS[items[0].status]}</dd>
            </div>
            <div>
              <dt className="text-[color:var(--muted-ink)]">Email</dt>
              <dd className="mt-1 font-medium text-[color:var(--navy)]">{items[0].email || "—"}</dd>
            </div>
            <div>
              <dt className="text-[color:var(--muted-ink)]">最近登入</dt>
              <dd className="mt-1 font-medium text-[color:var(--navy)]">{formatDateTime(items[0].lastLoginAt)}</dd>
            </div>
          </dl>
          {notice ? (
            <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {notice}
            </p>
          ) : null}
          {error && !dialog ? (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
        </section>
      ) : null}
      {!selfOnly ? (
      <section className="relative overflow-hidden rounded-3xl border border-[color:var(--navy)]/10 bg-[color:var(--navy)] shadow-[0_18px_40px_rgba(6,36,69,0.18)]">
        <Image
          src="/brand/freight-logistics-hero.jpg"
          alt=""
          fill
          priority
          className="object-cover opacity-40"
          sizes="(max-width: 1180px) 100vw, 1180px"
        />
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(4,24,47,0.94)_0%,rgba(6,36,69,0.82)_55%,rgba(10,58,102,0.62)_100%)]" />
        <div className="relative p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-cyan uppercase">
                Team access
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">
                多人一起管理後台
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-white/75">
                每位成員用自己的帳號登入。擁有者與管理員可以新增、調整或停用帳號；客服可以處理網站內容與客戶詢問。
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:shrink-0">
              {[
                { label: "成員", value: counts.total },
                { label: "啟用中", value: counts.active },
                { label: "管理者", value: counts.managers },
                { label: "客服", value: counts.editors },
                { label: "業務", value: counts.sales },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-sm"
                >
                  <p className="text-[10px] text-white/65">{stat.label}</p>
                  <p className="font-display text-lg font-bold leading-tight text-white">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {adminRoleList.map((role) => (
              <div
                key={role}
                className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-2 py-1.5 backdrop-blur-sm"
              >
                <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                  <Image
                    src={ROLE_COVER[role]}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="32px"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-white">
                    {ROLE_LABELS[role]}
                  </span>
                  <span className="line-clamp-1 block text-[11px] leading-4 text-white/65">
                    {ROLE_HINT[role]}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {!selfOnly ? (
      <div className="space-y-3">
        <p className="flex items-center gap-2 px-1 text-sm font-semibold text-[color:var(--navy)]">
          <span
            aria-hidden
            className="inline-block h-4 w-4 rounded-[4px] border border-[color:var(--navy)]/30 bg-white"
          />
          使用者
        </p>
      <section className="rounded-2xl border border-[color:var(--navy)]/8 bg-white p-4 shadow-[0_10px_30px_rgba(6,36,69,0.05)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold tracking-wide text-[color:var(--muted-ink)]">
              搜尋
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="帳號、顯示名稱、角色"
                className={pillField}
              />
            </label>
            <label className="block text-xs font-semibold tracking-wide text-[color:var(--muted-ink)]">
              角色
              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(event.target.value as AdminRole | "all")
                }
                className={pillField}
              >
                <option value="all">全部</option>
                <option value="owner">擁有者</option>
                <option value="admin">管理員</option>
                <option value="editor">客服</option>
                <option value="sales">業務</option>
              </select>
            </label>
            <label className="block text-xs font-semibold tracking-wide text-[color:var(--muted-ink)]">
              每頁
              <select
                value={pageSize}
                onChange={(event) =>
                  setPageSize(Number(event.target.value) as (typeof PAGE_SIZES)[number])
                }
                className={pillField}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettings((open) => !open)}
              className={btnSecondary}
            >
              設定
            </button>
            <button
              type="button"
              onClick={reload}
              disabled={reloading}
              className={btnSecondary}
            >
              {reloading ? "載入中…" : "重新載入"}
            </button>
            {canManage ? (
              <button
                type="button"
                onClick={openCreate}
                className="rounded-full bg-cyan px-4 py-2 text-sm font-bold text-[color:var(--navy-deep)] transition hover:brightness-110"
              >
                新增使用者
              </button>
            ) : null}
          </div>
        </div>
        {showSettings ? (
          <label className="mt-4 block max-w-xs text-xs font-semibold tracking-wide text-[color:var(--muted-ink)]">
            狀態
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as AdminUserStatus | "all")
              }
              className={pillField}
            >
              <option value="all">全部</option>
              <option value="active">啟用</option>
              <option value="disabled">停用</option>
            </select>
          </label>
        ) : null}
        <p className="mt-3 text-xs text-[color:var(--muted-ink)]">
          顯示 {filtered.length} / {items.length} 位成員
        </p>
        {notice ? (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        ) : null}
        {error && !dialog ? (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
      </section>
      </div>
      ) : null}

      {!selfOnly ? (
      <div className="space-y-3">
      <section className="overflow-hidden rounded-2xl border border-[color:var(--navy)]/8 bg-white shadow-[0_10px_30px_rgba(6,36,69,0.05)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--navy)]/8 text-sm font-medium text-[color:var(--muted-ink)]">
                <th scope="col" className="px-4 py-3 font-medium">帳號</th>
                <th scope="col" className="px-4 py-3 font-medium">顯示名稱</th>
                <th scope="col" className="px-4 py-3 font-medium">角色</th>
                <th scope="col" className="px-4 py-3 font-medium">最後登入</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-14 text-center">
                    <p className="font-display text-lg font-semibold text-[color:var(--navy)]">
                      尚無符合條件的帳號
                    </p>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[color:var(--muted-ink)]">
                      調整篩選，或新增一位協作夥伴一起管理後台。
                    </p>
                    {canManage ? (
                      <button
                        type="button"
                        onClick={openCreate}
                        className="mt-4 rounded-full bg-cyan px-4 py-2 text-sm font-bold text-[color:var(--navy-deep)] transition hover:brightness-110"
                      >
                        新增使用者
                      </button>
                    ) : null}
                  </td>
                </tr>
              ) : (
                pageItems.map((user) => {
                  const isSelf = actor.id === user.id || actor.username === user.username;
                  const editable = canEditUser(actor, user);
                  const manageable = canManageAccount(actor, user);
                  return (
                    <tr
                      key={user.id}
                      className="border-b border-[color:var(--navy)]/6 last:border-b-0"
                    >
                      <th scope="row" className="px-4 py-3.5 font-normal">
                        <span className="flex items-center gap-3">
                          <Portrait
                            avatarKey={user.avatarKey}
                            name={user.displayName || user.username}
                            className="h-9 w-9 ring-0"
                            plain
                          />
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="truncate font-medium text-[color:var(--navy)]">
                              @{user.username}
                            </span>
                            {isSelf ? (
                              <span className="shrink-0 rounded-full bg-cyan/25 px-1.5 py-0.5 text-[11px] font-semibold text-teal-700">
                                你
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </th>
                      <td className="px-4 py-3.5 text-[color:var(--navy)]">
                        {user.displayName}
                        {user.status === "disabled" ? (
                          <span className="ml-2 text-xs text-[color:var(--muted-ink)]">停用</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${ROLE_BADGE[user.role]}`}>
                          <RoleMark role={user.role} />
                          {ROLE_LABELS[user.role]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[color:var(--muted-ink)]">
                        {formatDateTime(user.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        {editable || manageable ? (
                          <div className="flex justify-end gap-2">
                            {editable ? (
                              <button
                                type="button"
                                aria-label={`編輯 ${user.displayName}`}
                                onClick={() => openEdit(user)}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition ${EDIT_BUTTON[user.role]}`}
                              >
                                <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
                                  <path
                                    fill="currentColor"
                                    d="M11.2 1.8a1.6 1.6 0 0 1 2.3 2.2L6.2 11.3 3 12.2l.9-3.2 7.3-7.2Zm1.1 1.1-.6.6 1 1 .6-.6a.6.6 0 0 0-.9-.9ZM5.4 10.2l5.2-5.2 1 1-5.2 5.2-1.4.4.4-1.4Z"
                                  />
                                </svg>
                              </button>
                            ) : null}
                            {manageable ? (
                              <button
                                type="button"
                                aria-label={`刪除 ${user.displayName}`}
                                disabled={isSelf || busy}
                                onClick={() => {
                                  setError(null);
                                  setDialog({ kind: "delete", user });
                                }}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#e7a3ab] text-white transition hover:brightness-95 disabled:opacity-40"
                              >
                                <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
                                  <path
                                    fill="currentColor"
                                    d="M6.2 2.2h3.6l.4.8H13v1.4H3V3h2.8l.4-.8ZM4.2 5.2h7.6l-.5 8.1a1 1 0 0 1-1 .9H5.7a1 1 0 0 1-1-.9l-.5-8.1Z"
                                  />
                                </svg>
                              </button>
                            ) : null}
                          </div>
                        ) : (
                          <p className="text-right text-xs text-[color:var(--muted-ink)]">
                            只有擁有者可以調整
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-sm text-[color:var(--muted-ink)]">
        <p>
          共 {filtered.length} 筆，第 {currentPage}/{totalPages} 頁
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={btnSecondary}
            disabled={currentPage <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            上一頁
          </button>
          <button
            type="button"
            className={btnSecondary}
            disabled={currentPage >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            下一頁
          </button>
        </div>
      </div>
      </div>
      ) : null}

      {dialog?.kind === "create" || editing ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[color:var(--navy-deep)]/55 p-4 sm:items-center">
          <button
            type="button"
            aria-label="關閉"
            className="absolute inset-0 cursor-default"
            onClick={() => {
              if (!busy) setDialog(null);
            }}
          />
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-dialog-title"
            onSubmit={(event) => {
              if (editing) void saveUser(event, editing);
              else void createUser(event);
            }}
            className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-[0_24px_60px_rgba(4,24,47,0.28)] lg:grid-cols-[1fr_240px]"
          >
            <div className="p-6 sm:p-7">
              <p className="text-xs font-semibold tracking-[0.16em] text-cyan uppercase">
                {editing ? "Update" : "Create"}
              </p>
              <h3 id="user-dialog-title" className="mt-1 font-display text-2xl font-bold text-[color:var(--navy)]">
                {isPersonalRole(actor.role) && editing ? "編輯我的資料" : editing ? "編輯成員" : "新增成員"}
              </h3>
              <p className="mt-2 text-sm text-[color:var(--muted-ink)]">
                {isPersonalRole(actor.role) && editing
                  ? "可以更新名稱、Email、頭像與密碼。留空密碼表示維持原密碼。"
                  : editing
                    ? "更新顯示資料、角色或密碼。留空密碼表示維持原密碼。"
                    : "建立後對方即可用這個帳號登入後台。"}
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[color:var(--muted-ink)] uppercase">
                  帳號
                  <input
                    required
                    disabled={Boolean(editing)}
                    value={draft.username}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, username: event.target.value }))
                    }
                    placeholder="ops.taipei"
                    className={fieldClass}
                  />
                </label>
                <label className="block text-xs font-semibold text-[color:var(--muted-ink)] uppercase">
                  顯示名稱
                  <input
                    required
                    value={draft.displayName}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        displayName: event.target.value,
                      }))
                    }
                    placeholder="台北營運"
                    className={fieldClass}
                  />
                </label>
                <label className="block text-xs font-semibold text-[color:var(--muted-ink)] uppercase sm:col-span-2">
                  Email
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, email: event.target.value }))
                    }
                    placeholder="name@northgo.com"
                    className={fieldClass}
                  />
                </label>
                <label className="block text-xs font-semibold text-[color:var(--muted-ink)] uppercase sm:col-span-2">
                  {editing ? "新密碼（可留空）" : "初始密碼"}
                  <span className="mt-1.5 flex gap-2">
                    <input
                      type={showPassword ? "text" : "password"}
                      required={!editing}
                      minLength={editing ? undefined : 8}
                      value={draft.password}
                      autoComplete="new-password"
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          password: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-[color:var(--navy)]/12 bg-white px-3 py-2 text-sm outline-none focus:border-[color:var(--navy-mid)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className={`${btnSecondary} shrink-0 self-center whitespace-nowrap`}
                    >
                      {showPassword ? "隱藏" : "顯示"}
                    </button>
                  </span>
                </label>
              </div>

              {isPersonalRole(actor.role) ? null : (
              <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-[color:var(--muted-ink)] uppercase">
                  角色
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {assignableRoles.map((role) => {
                    const selected = draft.role === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setDraft((current) => ({ ...current, role }))}
                        className={`overflow-hidden rounded-2xl border text-left transition ${
                          selected
                            ? "border-cyan ring-2 ring-cyan/50"
                            : "border-[color:var(--navy)]/10 hover:border-[color:var(--navy)]/30"
                        }`}
                      >
                        <span className="relative block h-14">
                          <Image
                            src={ROLE_COVER[role]}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="180px"
                          />
                        </span>
                        <span className="block px-3 py-2">
                          <span className="block text-sm font-semibold text-[color:var(--navy)]">
                            {ROLE_LABELS[role]}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-[color:var(--muted-ink)]">
                            {ROLE_HINT[role]}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              )}

              {isPersonalRole(actor.role) ? null : (
              <label className="mt-4 block text-xs font-semibold text-[color:var(--muted-ink)] uppercase">
                狀態
                <select
                  value={draft.status}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      status: event.target.value as AdminUserStatus,
                    }))
                  }
                  className={fieldClass}
                >
                  <option value="active">啟用，可登入</option>
                  <option value="disabled">停用，禁止登入</option>
                </select>
              </label>
              )}

              <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-[color:var(--muted-ink)] uppercase">
                  頭像圖片
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(Object.keys(AVATARS) as AvatarKey[]).map((key) => {
                    const selected = draft.avatarKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        title={AVATARS[key].label}
                        aria-label={AVATARS[key].label}
                        aria-pressed={selected}
                        onClick={() =>
                          setDraft((current) => ({ ...current, avatarKey: key }))
                        }
                        className={`relative h-12 w-12 overflow-hidden rounded-full ${
                          selected
                            ? "ring-2 ring-cyan ring-offset-2"
                            : "ring-1 ring-[color:var(--navy)]/15"
                        }`}
                      >
                        <Image
                          src={AVATARS[key].image}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {error ? (
                <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </p>
              ) : null}

              <div className="mt-5 flex flex-wrap gap-2">
                <button type="submit" disabled={busy} className={btnPrimary}>
                  {busy ? "儲存中…" : editing ? "儲存變更" : "建立帳號"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDialog(null)}
                  className={btnSecondary}
                >
                  取消
                </button>
              </div>
            </div>
            <aside className="relative hidden min-h-full overflow-hidden bg-[color:var(--navy)] lg:block">
              <Image
                src={ROLE_COVER[draft.role]}
                alt=""
                fill
                className="object-cover opacity-70"
                sizes="240px"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,24,47,0.2)_0%,rgba(4,24,47,0.88)_100%)]" />
              <div className="relative flex h-full flex-col justify-end p-5 text-white">
                <Portrait
                  avatarKey={draft.avatarKey}
                  name={draft.displayName || draft.username || "N"}
                  className="h-16 w-16"
                />
                <p className="mt-4 font-display text-xl font-bold">
                  {draft.displayName || "新成員"}
                </p>
                <p className="text-sm text-white/70">
                  @{draft.username || "username"}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-white/75">
                  {ROLE_LABELS[draft.role]} · {ROLE_HINT[draft.role]}
                </p>
              </div>
            </aside>
          </form>
        </div>
      ) : null}

      {deleting ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--navy-deep)]/55 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-user-title"
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_rgba(4,24,47,0.28)]"
          >
            <div className="relative h-28">
              <Image
                src={AVATARS[deleting.avatarKey].image}
                alt=""
                fill
                className="object-cover"
                sizes="480px"
              />
              <div className="absolute inset-0 bg-[color:var(--navy)]/45" />
            </div>
            <div className="px-6 pb-6">
              <div className="-mt-8">
                <Portrait
                  avatarKey={deleting.avatarKey}
                  name={deleting.displayName}
                  className="h-16 w-16"
                />
              </div>
              <h3 id="delete-user-title" className="mt-3 font-display text-xl font-bold text-[color:var(--navy)]">
                刪除 {deleting.displayName}？
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted-ink)]">
                @{deleting.username} 會立即無法登入。已留下的詢問與內容不會被刪除。這個動作無法復原。
              </p>
              {error ? (
                <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </p>
              ) : null}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void removeUser(deleting)}
                  className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                >
                  {busy ? "刪除中…" : "確認刪除"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDialog(null)}
                  className={btnSecondary}
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
