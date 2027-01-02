#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const locales = JSON.parse(readFileSync(join(root, "src/i18n/locales.json"), "utf8"));
const required = [
  "index.html",
  "privacy.html",
  "marketing/index.html",
  "llms.txt",
  "index.json",
  "sitemap.xml",
  "robots.txt",
  "favicon.svg",
  "og.png",
  "site.webmanifest",
  "apple-touch-icon.png",
  "home-screen-192.png",
  "home-screen-512.png",
  "404.html",
];

const errors = [];
for (const file of required) {
  if (!existsSync(join(dist, file))) errors.push(`missing ${file}`);
}

const cssFiles = existsSync(join(dist, "assets"))
  ? readdirSync(join(dist, "assets")).filter((name) => name.endsWith(".css"))
  : [];
const css = cssFiles.map((name) => readFileSync(join(dist, "assets", name), "utf8")).join("\n");
if (!css.includes("prefers-color-scheme: dark") && !css.includes("prefers-color-scheme:dark")) {
  errors.push("built CSS missing prefers-color-scheme: dark");
}
if (!css.includes("line-height: 1.65") && !css.includes("line-height:1.65")) {
  errors.push("built CSS missing tall-script line-height");
}

const sitemap = existsSync(join(dist, "sitemap.xml"))
  ? readFileSync(join(dist, "sitemap.xml"), "utf8")
  : "";
if (!sitemap.includes('hreflang="x-default"')) errors.push("sitemap missing x-default");
if (sitemap.includes("/404.html")) errors.push("sitemap must not include 404.html");

for (const code of locales.active) {
  const prefix = code === locales.default ? "" : `${code}/`;
  const htmlPath = join(dist, prefix, "index.html");
  if (!existsSync(htmlPath)) {
    errors.push(`missing ${prefix}index.html`);
    continue;
  }
  const html = readFileSync(htmlPath, "utf8");
  const loc = locales.locales.find((item) => item.code === code);
  if (!html.includes(`lang="${loc.htmlLang}"`)) errors.push(`${code} missing lang`);
  if (!html.includes(`dir="${loc.dir}"`)) errors.push(`${code} missing dir`);
  if (!html.includes('hreflang="x-default"')) errors.push(`${code} missing x-default`);
  if ((html.match(/<!doctype html>/gi) || []).length !== 1) errors.push(`${code} duplicate doctype`);
  const catalog = JSON.parse(readFileSync(join(root, "src/i18n/messages", `${code}.json`), "utf8"));
  if (!html.includes(catalog.metaTitle) && !html.includes(catalog.metaTitle.replaceAll("&", "&amp;"))) {
    errors.push(`${code} title not localized`);
  }
  if (!html.includes("CiteRight")) errors.push(`${code} missing CiteRight`);
  if (!html.includes("umami.smolkin.org/script.js")) errors.push(`${code} missing Umami`);
  if (!html.includes('type="application/ld+json"') || !html.includes(`"inLanguage":"${loc.htmlLang}"`)) {
    errors.push(`${code} missing localized WebApplication JSON-LD`);
  }
  if (loc.dir === "rtl" && !html.includes('<h1><bdi dir="ltr">CiteRight</bdi></h1>')) {
    errors.push(`${code} RTL index missing <bdi dir="ltr"> in noscript heading`);
  }

  const privacyPath = join(dist, prefix, "privacy.html");
  if (!existsSync(privacyPath)) {
    errors.push(`missing ${prefix}privacy.html`);
  } else {
    const priv = readFileSync(privacyPath, "utf8");
    if (!priv.includes("umami.smolkin.org/script.js")) errors.push(`${code} privacy missing Umami`);
    if (!priv.includes('property="og:site_name"') || !priv.includes('name="twitter:card"')) {
      errors.push(`${code} privacy missing OG/Twitter metadata`);
    }
    if (!priv.includes('rel="sitemap"')) errors.push(`${code} privacy missing sitemap link`);
    if (code !== locales.default) {
      if (!priv.includes("In the event of any discrepancy") || !priv.includes('href="/privacy.html"')) {
        errors.push(`${code} privacy missing Two-Tier Governing-Law English notice`);
      }
      if (loc.dir === "rtl" && !priv.includes('<bdi dir="ltr">')) {
        errors.push(`${code} RTL privacy missing <bdi dir="ltr"> isolation`);
      }
    }
  }

  const marketingPath = join(dist, prefix, "marketing", "index.html");
  if (!existsSync(marketingPath)) {
    errors.push(`missing ${prefix}marketing/index.html`);
  } else {
    const mkt = readFileSync(marketingPath, "utf8");
    if (!mkt.includes("umami.smolkin.org/script.js")) errors.push(`${code} marketing missing Umami`);
    if (!mkt.includes('property="og:site_name"') || !mkt.includes('name="twitter:card"')) {
      errors.push(`${code} marketing missing OG/Twitter metadata`);
    }
    if (!mkt.includes('rel="sitemap"')) errors.push(`${code} marketing missing sitemap link`);
    if (loc.dir === "rtl" && !mkt.includes('<bdi dir="ltr">')) {
      errors.push(`${code} RTL marketing missing <bdi dir="ltr"> isolation`);
    }
  }

  const nfPath = join(dist, prefix, "404.html");
  if (!existsSync(nfPath)) {
    errors.push(`missing ${prefix}404.html`);
  } else {
    const nf = readFileSync(nfPath, "utf8");
    if (!nf.includes(`lang="${loc.htmlLang}"`) || !nf.includes(`dir="${loc.dir}"`)) {
      errors.push(`${code} 404.html missing lang/dir`);
    }
    if (!nf.includes('name="robots" content="noindex"')) {
      errors.push(`${code} 404.html missing noindex`);
    }
    if (nf.includes("umami.smolkin.org") || nf.includes("data-website-id")) {
      errors.push(`${code} 404.html must not load analytics`);
    }
    const expectedHome = code === locales.default ? 'href="/"' : `href="/${code}/"`;
    if (!nf.includes(expectedHome)) {
      errors.push(`${code} 404.html missing localized home link ${expectedHome}`);
    }
    if (loc.dir === "rtl" && !nf.includes("\u2066CiteRight\u2069</title>")) {
      errors.push(`${code} RTL 404.html title missing bidi isolate around CiteRight`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`built-site checks passed for ${locales.active.length} locales`);
