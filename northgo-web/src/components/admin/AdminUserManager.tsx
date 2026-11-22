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

const adminRoleList: AdminRole[] = ["owner", "admin", "editor"];

const ROLE_LABELS: Record<AdminRole, string> = {
  owner: "擁有者",
  admin: "管理員",
  editor: "編輯者",
};

const ROLE_HINT: Record<AdminRole, string> = {
  owner: "可管理所有帳號，包含其他擁有者",
  admin: "可新增與管理管理員、編輯者",
  editor: "可登入處理內容與詢問，不能管理帳號",
};

const ROLE_COVER: Record<AdminRole, string> = {
  owner: "/brand/globe-marble.jpg",
  admin: "/brand/globe-light-ocean.jpg",
  editor: "/brand/globe-night.jpg",
};

const STATUS_LABELS: Record<AdminUserStatus, string> = {
  active: "啟用",
  disabled: "停用",
};

const ROLE_BADGE: Record<AdminRole, string> = {
  owner: "bg-cyan/20 text-[color:var(--navy)] ring-cyan/40",
  admin: "bg-sky-50 text-sky-800 ring-sky-200",
  editor: "bg-slate-100 text-slate-600 ring-slate-200",
};

const STATUS_BADGE: Record<AdminUserStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  disabled: "bg-rose-50 text-rose-700 ring-rose-200",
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
  const hh = String(date.getHours()).padStart(2, "0");
  const mi = String(date.getMinutes()).padStart(2, "0");
  return `${yyyy}/${mm}/${dd} ${hh}:${mi}`;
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

function canEditUser(actor: Actor, user: AdminUserPublic) {
  if (actor.role === "owner") return true;
  if (actor.role === "admin") return user.role !== "owner";
  return false;
}

function Portrait({
  avatarKey,
  name,
  className,
}: {
  avatarKey: AvatarKey;
  name: string;
  className?: string;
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
      <span className="absolute inset-0 bg-[color:var(--navy)]/35" />
      <span className="relative m-auto text-sm font-bold text-white">
        {initials(name)}
      </span>
    </span>
  );
}

export function AdminUserManager({ initialItems, actor }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<AdminRole | "all">("all");
  const [statusFilter, setStatusFilter] = useState<AdminUserStatus | "all">(
    "all",
  );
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

  const assignableRoles = (actor.role === "owner"
    ? adminRoleList
    : adminRoleList.filter((role) => role !== "owner")) as AdminRole[];

  function openCreate() {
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
          role: draft.role,
          status: draft.status,
          avatarKey: draft.avatarKey,
          password: draft.password,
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

  async function toggleStatus(user: AdminUserPublic) {
    setBusy(true);
    setError(null);
    try {
      const next = user.status === "active" ? "disabled" : "active";
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        item?: AdminUserPublic;
        error?: string;
      };
      if (!res.ok || !json.item) throw new Error(json.error || "更新失敗");
      setItems((prev) =>
        prev.map((item) => (item.id === user.id ? json.item! : item)),
      );
      setNotice(
        next === "active"
          ? `${json.item.displayName} 已重新啟用。`
          : `${json.item.displayName} 已停用，無法再登入。`,
      );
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
        <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.3fr_0.9fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-cyan uppercase">
              Team access
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              多人一起管理後台
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">
              每位成員用自己的帳號登入。擁有者與管理員可以新增、調整或停用帳號；編輯者可以處理網站內容與客戶詢問。
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {adminRoleList.map((role) => (
                <div
                  key={role}
                  className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 p-2 pr-3 backdrop-blur-sm"
                >
                  <span className="relative h-10 w-10 overflow-hidden rounded-xl">
                    <Image
                      src={ROLE_COVER[role]}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="40px"
                    />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">
                      {ROLE_LABELS[role]}
                    </span>
                    <span className="block text-[11px] leading-snug text-white/65">
                      {ROLE_HINT[role]}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "成員", value: counts.total },
              { label: "啟用中", value: counts.active },
              { label: "管理者", value: counts.managers },
              { label: "編輯者", value: counts.editors },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm"
              >
                <p className="text-[11px] tracking-wide text-white/65 uppercase">
                  {stat.label}
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-white">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[color:var(--navy)]/8 bg-white p-4 shadow-[0_10px_30px_rgba(6,36,69,0.05)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold tracking-wide text-[color:var(--muted-ink)] uppercase">
              搜尋
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="姓名、帳號、Email"
                className={`${fieldClass} mt-1`}
              />
            </label>
            <label className="block text-xs font-semibold tracking-wide text-[color:var(--muted-ink)] uppercase">
              角色
              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(event.target.value as AdminRole | "all")
                }
                className={`${fieldClass} mt-1`}
              >
                <option value="all">全部</option>
                <option value="owner">擁有者</option>
                <option value="admin">管理員</option>
                <option value="editor">編輯者</option>
              </select>
            </label>
            <label className="block text-xs font-semibold tracking-wide text-[color:var(--muted-ink)] uppercase">
              狀態
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as AdminUserStatus | "all")
                }
                className={`${fieldClass} mt-1`}
              >
                <option value="all">全部</option>
                <option value="active">啟用</option>
                <option value="disabled">停用</option>
              </select>
            </label>
          </div>
          <button type="button" onClick={openCreate} className={btnPrimary}>
            新增成員
          </button>
        </div>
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

      {filtered.length === 0 ? (
        <section className="relative overflow-hidden rounded-3xl border border-[color:var(--navy)]/8 bg-white shadow-[0_10px_30px_rgba(6,36,69,0.05)]">
          <div className="relative h-48 w-full">
            <Image
              src="/brand/globe-light-ocean-v2.jpg"
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 1180px) 100vw, 1180px"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.05)_0%,rgba(255,255,255,0.94)_100%)]" />
          </div>
          <div className="relative -mt-12 px-6 pb-8 text-center">
            <p className="font-display text-xl font-semibold text-[color:var(--navy)]">
              尚無符合條件的帳號
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[color:var(--muted-ink)]">
              調整篩選，或新增一位協作夥伴一起管理後台。
            </p>
            <button type="button" onClick={openCreate} className={`${btnPrimary} mt-4`}>
              新增成員
            </button>
          </div>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((user) => {
            const isSelf = actor.id === user.id || actor.username === user.username;
            const editable = canEditUser(actor, user);
            return (
              <article
                key={user.id}
                className="overflow-hidden rounded-2xl border border-[color:var(--navy)]/8 bg-white shadow-[0_10px_30px_rgba(6,36,69,0.05)]"
              >
                <div className="relative h-28">
                  <Image
                    src={ROLE_COVER[user.role]}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="420px"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,24,47,0.05)_0%,rgba(4,24,47,0.72)_100%)]" />
                  <div className="absolute inset-x-4 bottom-3 flex items-center gap-3">
                    <Portrait
                      avatarKey={user.avatarKey}
                      name={user.displayName || user.username}
                      className="h-14 w-14"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-semibold text-white">
                        {user.displayName}
                      </p>
                      <p className="truncate text-xs text-white/75">@{user.username}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${ROLE_BADGE[user.role]}`}>
                      {ROLE_LABELS[user.role]}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_BADGE[user.status]}`}>
                      {STATUS_LABELS[user.status]}
                    </span>
                    {isSelf ? (
                      <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[color:var(--navy)] ring-1 ring-[color:var(--navy)]/20">
                        目前登入
                      </span>
                    ) : null}
                  </div>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[color:var(--muted-ink)]">Email</dt>
                      <dd className="truncate text-right text-[color:var(--navy)]">
                        {user.email || "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[color:var(--muted-ink)]">最近登入</dt>
                      <dd className="text-right text-[color:var(--navy)]">
                        {formatDateTime(user.lastLoginAt)}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-xs leading-relaxed text-[color:var(--muted-ink)]">
                    {ROLE_HINT[user.role]}
                  </p>
                  {editable ? (
                    <div className="flex flex-wrap gap-2 border-t border-[color:var(--navy)]/8 pt-3">
                      <button type="button" onClick={() => openEdit(user)} className={btnSecondary}>
                        編輯
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void toggleStatus(user)}
                        className={btnSecondary}
                      >
                        {user.status === "active" ? "停用" : "啟用"}
                      </button>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => {
                          setError(null);
                          setDialog({ kind: "delete", user });
                        }}
                        className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition hover:border-rose-300 disabled:opacity-50"
                      >
                        刪除
                      </button>
                    </div>
                  ) : (
                    <p className="border-t border-[color:var(--navy)]/8 pt-3 text-xs text-[color:var(--muted-ink)]">
                      只有擁有者可以調整這位帳號。
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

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
                {editing ? "編輯成員" : "新增成員"}
              </h3>
              <p className="mt-2 text-sm text-[color:var(--muted-ink)]">
                {editing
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

              <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-[color:var(--muted-ink)] uppercase">
                  角色
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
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
