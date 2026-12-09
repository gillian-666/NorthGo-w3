import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

function readBump() {
  try {
    return readFileSync(path.join(process.cwd(), "BUMP"), "utf8").trim();
  } catch {
    return "";
  }
}

const appVersion = process.env.NEXT_PUBLIC_APP_VERSION?.trim() || readBump();

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isGithubPages = process.env.GITHUB_PAGES === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const legalSlugs = ["privacy-policy", "terms", "cookie-policy", "disclaimer"];

// Pages live at /[locale]/legal/[slug]. There is no next-intl middleware, so
// unprefixed /legal/* does not resolve. Legacy Webflow paths were English.
const legalRedirects = [
  ...legalSlugs.flatMap((slug) => [
    {
      source: `/${slug}`,
      destination: `/en/legal/${slug}`,
      permanent: true,
    },
    {
      source: `/:locale(en|zh-tw|ja|vi)/${slug}`,
      destination: `/:locale/legal/${slug}`,
      permanent: true,
    },
  ]),
  {
    source: "/legal/:slug(privacy-policy|terms|cookie-policy|disclaimer)",
    destination: "/en/legal/:slug",
    permanent: true,
  },
];

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  ...(isGithubPages
    ? {
        output: "export" as const,
        trailingSlash: true,
        images: { unoptimized: true },
        ...(basePath
          ? {
              basePath,
              assetPrefix: basePath,
            }
          : {}),
      }
    : {
        images: {
          remotePatterns: [
            {
              protocol: "https",
              hostname: "cdn.prod.website-files.com",
            },
            {
              protocol: "https",
              hostname: "cdn.sanity.io",
            },
          ],
        },
        async redirects() {
          return legalRedirects;
        },
      }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);

// Bindings (D1) for local `next dev`. Skipped for GitHub Pages static export.
if (!isGithubPages) {
  initOpenNextCloudflareForDev();
}
