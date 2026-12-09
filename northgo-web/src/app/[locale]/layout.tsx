import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Analytics } from "@/components/Analytics";
import { OrganizationJsonLd } from "@/components/JsonLd";
import { LocaleHtmlLang } from "@/components/LocaleHtmlLang";
import { routing, localeHtmlLang, type Locale } from "@/i18n/routing";
import { assetPath } from "@/lib/paths";
import { listPublicMenu } from "@/lib/site-menus";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();
  const menu = await listPublicMenu(locale as Locale);
  const htmlLang = localeHtmlLang[locale as Locale];
  const heroGlobe = `url("${assetPath("/brand/globe-light-ocean.jpg")}")`;

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ ["--hero-globe-image" as string]: heroGlobe }}
    >
      <LocaleHtmlLang lang={htmlLang} />
      <NextIntlClientProvider messages={messages}>
        <a href="#main" className="skip-link">
          {(messages as { nav?: { skip?: string } }).nav?.skip ??
            "Skip to content"}
        </a>
        <Header items={menu} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer items={menu} />
        <OrganizationJsonLd />
        <Analytics />
      </NextIntlClientProvider>
    </div>
  );
}
