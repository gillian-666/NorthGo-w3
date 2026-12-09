import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { assetPath } from "@/lib/paths";
import { getAppVersion } from "@/lib/version";
import type { PublicNavItem } from "@/lib/site-menus";

export async function Footer({ items }: { items: PublicNavItem[] }) {
  const t = await getTranslations("footer");
  const year = new Date().getFullYear();
  const version = getAppVersion();
  const menu = items;
  const roots = menu
    .filter((item) => !item.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const group = roots.find((item) => item.kind === "group");
  const serviceLinks = group
    ? menu
        .filter((item) => item.parentId === group.id && item.kind === "link")
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];
  const companyLinks = roots.filter((item) => item.kind === "link");

  return (
    <footer className="mt-auto border-t border-white/10 bg-[color:var(--navy-deep)] text-white">
      <div className="mx-auto grid w-[min(1180px,calc(100%-2rem))] gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <Link href="/" aria-label="Northgo">
            <img
              src={assetPath("/brand/logo-teal-white.svg")}
              alt="Northgo"
              width={160}
              height={31}
              className="h-8 w-auto"
            />
          </Link>
          <p className="mt-3 max-w-xs text-sm text-white/70">{t("tagline")}</p>
        </div>

        <div>
          <p className="text-xs tracking-wider text-white/50 uppercase">
            {group?.label || t("services")}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {serviceLinks.map((item) => (
              <li key={item.id}>
                <Link href={item.href as "/about"} className="hover:text-cyan">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-wider text-white/50 uppercase">
            {t("company")}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {companyLinks.map((item) => (
              <li key={item.id}>
                <Link href={item.href as "/about"} className="hover:text-cyan">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-wider text-white/50 uppercase">
            {t("legal")}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/legal/privacy-policy" className="hover:text-cyan">
                {t("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/legal/terms" className="hover:text-cyan">
                {t("terms")}
              </Link>
            </li>
            <li>
              <Link href="/legal/cookie-policy" className="hover:text-cyan">
                {t("cookie")}
              </Link>
            </li>
            <li>
              <Link href="/legal/disclaimer" className="hover:text-cyan">
                {t("disclaimer")}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/45">
        {t("rights", { year })}
        <span className="mx-2 text-white/25" aria-hidden>
          ·
        </span>
        <span title="App version">v{version}</span>
      </div>
    </footer>
  );
}
