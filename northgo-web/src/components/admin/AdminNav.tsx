"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";

type Role = "owner" | "admin" | "editor" | "sales";

type NavItem = {
  href: string;
  label: string;
  match: string;
  exact?: boolean;
  roles?: ReadonlyArray<Role>;
  icon: IconName;
};

type IconName =
  | "home"
  | "inbox"
  | "content"
  | "media"
  | "pages"
  | "users"
  | "menu"
  | "roles";

const contentItems: NavItem[] = [
  { href: "/admin", label: "總覽", match: "/admin", exact: true, icon: "home" },
  { href: "/admin/enquiries", label: "客戶詢問", match: "/admin/enquiries", icon: "inbox" },
  { href: "/admin/content", label: "網站內容", match: "/admin/content", icon: "content" },
  { href: "/admin/media", label: "媒體", match: "/admin/media", icon: "media" },
  { href: "/admin/pages", label: "動態頁面", match: "/admin/pages", icon: "pages" },
];

const systemItems: NavItem[] = [
  {
    href: "/admin/users",
    label: "使用者",
    match: "/admin/users",
    roles: ["owner", "admin", "editor", "sales"],
    icon: "users",
  },
  { href: "/admin/menus", label: "選單管理", match: "/admin/menus", icon: "menu" },
  { href: "/admin/roles", label: "角色權限", match: "/admin/roles", icon: "roles" },
];

type Props = {
  role?: string;
  roleLabel: string;
  username: string;
  displayName: string;
  version: string;
  initial: string;
  children: ReactNode;
};

function isActive(pathname: string, item: NavItem) {
  return item.exact
    ? pathname === item.match
    : pathname === item.match || pathname.startsWith(`${item.match}/`);
}

function visibleItems(items: NavItem[], role?: string) {
  return items.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(role as Role);
  });
}

export function AdminFrame({
  role,
  roleLabel,
  username,
  displayName,
  version,
  initial,
  children,
}: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [folders, setFolders] = useState({ content: true, system: true });

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const content = visibleItems(contentItems, role);
  const system = visibleItems(systemItems, role).map((item) =>
    item.href === "/admin/users" && (role === "editor" || role === "sales")
      ? { ...item, label: "我的資料" }
      : item,
  );

  return (
    <div className="min-h-screen bg-[#e8eef5] text-[color:var(--text-ink)]">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 bg-[color:var(--navy)] px-3 text-white md:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white hover:bg-white/10 md:hidden"
            aria-label={open ? "關閉功能選單" : "開啟功能選單"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <MenuIcon />
          </button>
          <span className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-xl bg-white/10 px-2.5 font-display text-sm font-bold tracking-tight">
            <Link href="/admin" className="!text-white">
              North
            </Link>
            <Link
              href="/zh-tw"
              title="回到前台"
              aria-label="回到前台"
              className="!text-cyan shrink-0 underline-offset-2 transition hover:!text-white hover:underline focus-visible:!text-white focus-visible:underline"
            >
              go
            </Link>
          </span>
          <Link href="/admin" className="!text-white min-w-0">
            <span className="block truncate font-display text-base font-bold leading-none">
              後台管理
            </span>
            <span className="mt-1 block text-[11px] text-white/55">v{version}</span>
          </Link>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-2 sm:inline-flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan/25 text-sm font-bold text-white">
              {initial}
            </span>
            <span className="leading-tight">
              <span className="flex items-center gap-2">
                <span className="text-sm font-semibold">{displayName}</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-cyan">
                  {roleLabel}
                </span>
              </span>
              <span className="block text-[11px] text-white/55">@{username}</span>
            </span>
          </span>
          <Link
            href="/admin/users"
            className="!text-white hidden rounded-full bg-white/10 px-3.5 py-2 text-sm font-medium hover:bg-white/15 sm:inline-flex"
          >
            我的帳號
          </Link>
          <AdminLogoutButton />
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {open ? (
          <button
            type="button"
            aria-label="關閉功能選單"
            className="fixed inset-0 top-16 z-30 bg-[color:var(--navy-deep)]/50 md:hidden"
            onClick={() => setOpen(false)}
          />
        ) : null}
        <aside
          className={`${open ? "translate-x-0" : "-translate-x-full"} fixed top-16 bottom-0 z-30 flex w-[248px] shrink-0 flex-col overflow-y-auto bg-[#181818] py-1 text-[#cccccc] transition md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:max-h-[calc(100vh-4rem)] md:translate-x-0 md:self-start`}
        >
          <p className="flex h-8 items-center px-4 text-[11px] font-semibold tracking-[0.14em] text-[#bbbbbb] uppercase">
            功能
          </p>
          <SidebarGroup
            label="內容管理"
            items={content}
            pathname={pathname}
            expanded={folders.content}
            onToggle={() => setFolders((current) => ({ ...current, content: !current.content }))}
          />
          {system.length > 0 ? (
            <SidebarGroup
              label="系統設定"
              items={system}
              pathname={pathname}
              expanded={folders.system}
              onToggle={() => setFolders((current) => ({ ...current, system: !current.system }))}
            />
          ) : null}
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

function SidebarGroup({
  label,
  items,
  pathname,
  expanded,
  onToggle,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex h-[22px] w-full items-center gap-1 pr-2 text-left text-[13px] font-medium text-[#cccccc] hover:bg-[#2a2d2e]"
        style={{ paddingLeft: 4 }}
      >
        <Chevron open={expanded} />
        <FolderIcon open={expanded} />
        <span className="truncate">{label}</span>
      </button>
      {expanded ? (
        <div className="relative ml-[15px] border-l border-white/10">
          {items.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-[22px] items-center gap-1.5 pr-2 pl-2 text-[13px] ${
                  active
                    ? "bg-[#04395e] !text-white"
                    : "!text-[#cccccc] hover:bg-[#2a2d2e]"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <ItemIcon name={item.icon} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 text-[#cccccc] transition-transform ${open ? "rotate-90" : ""}`}
    >
      <path d="M6 4.5 10 8l-4 3.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function FolderIcon({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 text-[#dcb67a]">
      {open ? (
        <path fill="currentColor" d="M1.5 4.2A1.2 1.2 0 0 1 2.7 3h3.1l1.1 1.3h6.4A1.2 1.2 0 0 1 14.5 5.5v.7H2.2L3 12.2a1 1 0 0 0 1 .8h8.8l.8-6.8H1.5V4.2Z" />
      ) : (
        <path fill="currentColor" d="M1.8 3.4A1.2 1.2 0 0 1 3 2.2h3.1L7.2 3.6h5.6A1.2 1.2 0 0 1 14 4.8v7a1.2 1.2 0 0 1-1.2 1.2H3A1.2 1.2 0 0 1 1.8 11.8V3.4Z" />
      )}
    </svg>
  );
}

function ItemIcon({ name }: { name: IconName }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true as const };
  if (name === "home") {
    return (
      <svg {...common}>
        <path d="M2.5 7.2 8 2.8l5.5 4.4V13a1 1 0 0 1-1 1H9.2V9.6H6.8V14H3.5a1 1 0 0 1-1-1V7.2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "inbox") {
    return (
      <svg {...common}>
        <path d="M2.5 8.5 4 3.5h8l1.5 5M2.5 8.5h3l1 1.8h3l1-1.8h3V12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V8.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "content") {
    return (
      <svg {...common}>
        <path d="M4 2.5h5.2L12.5 5.8V13a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1v-9.5a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.3" />
        <path d="M9 2.8V6h3.2M5 8.5h6M5 11h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "media") {
    return (
      <svg {...common}>
        <rect x="2.5" y="3" width="11" height="10" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
        <path d="m4 11 2.2-2.4 1.6 1.6L10 7.5 12 11" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "pages") {
    return (
      <svg {...common}>
        <rect x="2.5" y="2.5" width="11" height="11" rx="1.4" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2.5 6h11M6 6v7.5" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (name === "menu") {
    return (
      <svg {...common}>
        <path d="M3 4.5h10M3 8h10M3 11.5h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "roles") {
    return (
      <svg {...common}>
        <path d="M8 2.2 12.5 4v3.2c0 2.6-1.7 4.5-4.5 5.6C5.2 11.7 3.5 9.8 3.5 7.2V4L8 2.2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M6.2 7.6 7.4 8.8 9.8 6.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="8" cy="5.2" r="2.1" stroke="currentColor" strokeWidth="1.3" />
      <path d="M3.5 13.2c.7-2 2.3-3 4.5-3s3.8 1 4.5 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
