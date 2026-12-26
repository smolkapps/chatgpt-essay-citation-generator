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
  if (!existsSync(join(dist, prefix, "privacy.html"))) errors.push(`missing ${prefix}privacy.html`);
  else if (!readFileSync(join(dist, prefix, "privacy.html"), "utf8").includes("umami.smolkin.org/script.js")) {
    errors.push(`${code} privacy missing Umami`);
  }
  if (!existsSync(join(dist, prefix, "marketing", "index.html"))) {
    errors.push(`missing ${prefix}marketing/index.html`);
  } else if (!readFileSync(join(dist, prefix, "marketing", "index.html"), "utf8").includes("umami.smolkin.org/script.js")) {
    errors.push(`${code} marketing missing Umami`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`built-site checks passed for ${locales.active.length} locales`);
