"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { assetPath } from "@/lib/paths";
import type { PublicNavItem } from "@/lib/site-menus";
import { LanguageSwitcher } from "./LanguageSwitcher";

type Props = {
  items: PublicNavItem[];
};

function isCurrent(pathname: string, href: string) {
  if (!href || href.includes("#")) return false;
  const path = href.split("#")[0];
  return pathname === path || pathname.startsWith(`${path}/`);
}

function sorted(items: PublicNavItem[]) {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function Header({ items }: Props) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const roots = sorted(items.filter((item) => !item.parentId));

  function childrenOf(id: string) {
    return sorted(items.filter((item) => item.parentId === id));
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[color:var(--navy-deep)]/90 text-white backdrop-blur-md">
      <div className="mx-auto flex w-[min(1180px,calc(100%-2rem))] items-center justify-between gap-4 py-3">
        <Link href="/" className="flex items-center" aria-label="Northgo">
          <img
            src={assetPath("/brand/logo-teal-blue.svg")}
            alt="Northgo"
            width={160}
            height={31}
            className="h-8 w-auto"
          />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {roots.map((item) => {
            if (item.kind === "group") {
              const children = childrenOf(item.id);
              if (children.length === 0) return null;
              return (
                <div key={item.id} className="group relative">
                  <button
                    type="button"
                    className="text-sm text-white/85 transition hover:text-cyan"
                  >
                    {item.label}
                  </button>
                  <div className="invisible absolute left-0 top-full z-20 min-w-[220px] translate-y-2 rounded-xl border border-[color:var(--line)] bg-[color:var(--navy)] p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:translate-y-1 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    {children.map((child) => (
                      <Link
                        key={child.id}
                        href={child.href as "/about"}
                        className="block rounded-lg px-3 py-2 text-sm text-white/90 hover:bg-white/5 hover:text-cyan"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }

            if (item.kind === "button") {
              return (
                <Link
                  key={item.id}
                  href={item.href as "/contact"}
                  className="rounded-full border border-cyan px-4 py-2 text-sm font-semibold text-cyan transition hover:bg-cyan hover:text-[color:var(--navy-deep)]"
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href as "/about"}
                className={`text-sm transition hover:text-cyan ${
                  isCurrent(pathname, item.href) ? "text-cyan" : "text-white/85"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <LanguageSwitcher />
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher compact />
          <button
            type="button"
            className="rounded-lg border border-white/20 px-3 py-2 text-sm"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? t("close") : t("menu")}
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="mobile-nav"
          className="border-t border-white/10 bg-[color:var(--navy-deep)] lg:hidden"
        >
          <div className="mx-auto flex w-[min(1180px,calc(100%-2rem))] flex-col gap-1 py-3">
            {roots.map((item) => {
              if (item.kind === "group") {
                const children = childrenOf(item.id);
                if (children.length === 0) return null;
                return (
                  <div key={item.id}>
                    <p className="px-2 text-xs tracking-wide text-white/50 uppercase">
                      {item.label}
                    </p>
                    {children.map((child) => (
                      <Link
                        key={child.id}
                        href={child.href as "/about"}
                        className="block rounded-lg px-3 py-2 text-sm hover:bg-white/5"
                        onClick={() => setOpen(false)}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                );
              }

              if (item.kind === "button") {
                return (
                  <Link
                    key={item.id}
                    href={item.href as "/contact"}
                    className="mt-2 rounded-full border border-cyan px-4 py-2 text-center text-sm font-semibold text-cyan"
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={item.href as "/about"}
                  className="rounded-lg px-3 py-2 text-sm hover:bg-white/5"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </header>
  );
}
