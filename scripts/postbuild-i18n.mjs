#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const locales = JSON.parse(readFileSync(join(root, "src/i18n/locales.json"), "utf8"));
const catalogs = Object.fromEntries(
  locales.active.map((code) => [
    code,
    JSON.parse(readFileSync(join(root, "src/i18n/messages", `${code}.json`), "utf8")),
  ]),
);

const SITE = locales.site;
const DEFAULT = locales.default;

function info(code) {
  return locales.locales.find((item) => item.code === code);
}

function pageUrl(code, page) {
  const prefix = code === DEFAULT ? "" : `/${code}`;
  if (page === "privacy") return `${SITE}${prefix}/privacy.html`;
  if (page === "marketing") return `${SITE}${prefix}/marketing/`;
  return `${SITE}${prefix}/`;
}

function hreflangTags(page) {
  const tags = locales.active.map((code) => {
    const loc = info(code);
    return `<link rel="alternate" hreflang="${loc.htmlLang}" href="${pageUrl(code, page)}" />`;
  });
  tags.push(`<link rel="alternate" hreflang="x-default" href="${pageUrl(DEFAULT, page)}" />`);
  return tags.join("\n    ");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function write(path, contents) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function localizeAppHtml(html, code) {
  const loc = info(code);
  const msg = catalogs[code];
  const canonical = pageUrl(code, "home");
  let out = html.replace(/<html lang="[^"]*" dir="[^"]*"/, `<html lang="${loc.htmlLang}" dir="${loc.dir}"`);
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(msg.metaTitle)}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(msg.metaDescription)}" />`,
  );
  out = out.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${canonical}" />`,
  );
  out = out.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escapeHtml(msg.metaTitle)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(msg.metaDescription)}" />`,
  );
  out = out.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${canonical}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:alt" content="${escapeHtml(msg.ogImageAlt)}" />`,
  );
  out = out.replace(
    /<meta property="og:locale" content="[^"]*" \/>/,
    `<meta property="og:locale" content="${loc.og}" />`,
  );
  out = out.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${escapeHtml(msg.metaTitle)}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(msg.metaDescription)}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:image:alt" content="${escapeHtml(msg.ogImageAlt)}" />`,
  );
  out = out.replace(
    /<h1>(?:Citation &amp; Bibliography Generator|CiteRight)<\/h1>/,
    `<h1>${escapeHtml(msg.heading)}</h1>`,
  );
  if (!out.includes('property="og:site_name"')) {
    out = out.replace(
      '<meta property="og:type" content="website" />',
      `<meta property="og:type" content="website" />\n    <meta property="og:site_name" content="${escapeHtml(msg.appName)}" />`,
    );
  } else {
    out = out.replace(
      /<meta property="og:site_name" content="[^"]*" \/>/,
      `<meta property="og:site_name" content="${escapeHtml(msg.appName)}" />`,
    );
  }
  out = out.replace(
    /<p>\s*This app formats your sources[\s\S]*?<\/p>/,
    `<p>${escapeHtml(msg.noscriptBody)}</p>`,
  );
  if (!out.includes('hreflang="x-default"')) {
    out = out.replace("</head>", `    ${hreflangTags("home")}\n  </head>`);
  }
  return out;
}

function pageShell({ code, title, description, canonical, page, body }) {
  const loc = info(code);
  const tall =
    loc.htmlLang === "my" || loc.htmlLang === "th" || loc.htmlLang === "hi" || loc.htmlLang === "vi"
      ? " line-height:1.65;"
      : "";
  return `<!doctype html>
<html lang="${loc.htmlLang}" dir="${loc.dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#1f6feb" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#0d1117" media="(prefers-color-scheme: dark)" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="canonical" href="${canonical}" />
  ${hreflangTags(page)}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${SITE}/og.png" />
  <meta property="og:locale" content="${loc.og}" />
  <style>
    :root { color-scheme: light dark; --bg:#f6f8fa; --text:#1c2128; --muted:#57606a; --accent:#1f6feb; --panel:#fff; --border:#d0d7de; }
    @media (prefers-color-scheme: dark) { :root { --bg:#0d1117; --text:#e6edf3; --muted:#9aa4b2; --accent:#2f81f7; --panel:#161b22; --border:#30363d; } }
    body { margin:0; font: 16px/1.5 ui-sans-serif, system-ui, sans-serif; background:var(--bg); color:var(--text);${tall} }
    main { max-width: 46rem; margin-inline: auto; padding: 40px 20px 64px; }
    a { color: var(--accent); }
    a.cta { display:inline-block; background:var(--accent); color:#fff; text-decoration:none; font-weight:700; padding:10px 16px; border-radius:10px; }
    p, li { color: var(--muted); text-align: start; }
    .banner { color: var(--muted); }
    code, .ltr { direction: ltr; unicode-bidi: isolate; }
  </style>
  <script
    defer
    src="https://umami.smolkin.org/script.js"
    data-website-id="0ee0e19b-b29b-4c98-b3f6-a92a43b4ba5a"
  ></script>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>
`;
}

function privacyHtml(code) {
  const msg = catalogs[code];
  const home = code === DEFAULT ? "/" : `/${code}/`;
  const banner =
    code === DEFAULT
      ? ""
      : `<p class="banner">${escapeHtml(msg.privacyGoverns)} <a href="/privacy.html">English</a></p>`;
  return pageShell({
    code,
    title: msg.privacyTitle,
    description: msg.privacyP1,
    canonical: pageUrl(code, "privacy"),
    page: "privacy",
    body: `${banner}
    <h1>${escapeHtml(msg.privacyTitle)}</h1>
    <p>${escapeHtml(msg.privacyP1)}</p>
    <p>${escapeHtml(msg.privacyP2)}</p>
    <p>${escapeHtml(msg.privacyP3)}</p>
    <p><a href="${home}">${escapeHtml(msg.privacyReturn)}</a></p>`,
  });
}

function marketingHtml(code) {
  const msg = catalogs[code];
  const home = code === DEFAULT ? "/" : `/${code}/`;
  return pageShell({
    code,
    title: msg.marketingTitle,
    description: msg.marketingLead,
    canonical: pageUrl(code, "marketing"),
    page: "marketing",
    body: `<h1>${escapeHtml(msg.appName)}</h1>
    <p>${escapeHtml(msg.marketingLead)}</p>
    <p><a class="cta" href="${home}">${escapeHtml(msg.marketingCta)}</a></p>
    <h2>${escapeHtml(msg.marketingHow)}</h2>
    <p>${escapeHtml(msg.marketingHowBody)}</p>
    <p>${escapeHtml(msg.marketingKeep)}</p>
    <p>${escapeHtml(msg.marketingWho)}</p>
    <p><a href="${code === DEFAULT ? "/privacy.html" : `/${code}/privacy.html`}">${escapeHtml(msg.privacyTitle)}</a></p>`,
  });
}

function notFoundHtml() {
  const msg = catalogs.en;
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(msg.notFoundTitle)} · ${escapeHtml(msg.appName)}</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="canonical" href="${SITE}/404.html" />
  <style>
    :root { color-scheme: light dark; --bg:#f6f8fa; --text:#1c2128; --muted:#57606a; --accent:#1f6feb; }
    @media (prefers-color-scheme: dark) { :root { --bg:#0d1117; --text:#e6edf3; --muted:#9aa4b2; --accent:#2f81f7; } }
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:var(--bg); color:var(--text); font:16px/1.5 system-ui,sans-serif; }
    main { max-width:34rem; padding:2rem; text-align:center; }
    a { color:var(--accent); }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(msg.notFoundTitle)}</h1>
    <p>${escapeHtml(msg.notFoundBody)}</p>
    <p><a href="/">${escapeHtml(msg.notFoundHome)}</a></p>
  </main>
</body>
</html>
`;
}

if (!existsSync(join(dist, "index.html"))) {
  throw new Error("dist/index.html missing; run vite build first");
}

const englishHtml = readFileSync(join(dist, "index.html"), "utf8");
write(join(dist, "index.html"), localizeAppHtml(englishHtml, DEFAULT));
write(join(dist, "privacy.html"), privacyHtml(DEFAULT));
write(join(dist, "marketing", "index.html"), marketingHtml(DEFAULT));
write(join(dist, "404.html"), notFoundHtml());

for (const code of locales.active) {
  if (code === DEFAULT) continue;
  write(join(dist, code, "index.html"), localizeAppHtml(englishHtml, code));
  write(join(dist, code, "privacy.html"), privacyHtml(code));
  write(join(dist, code, "marketing", "index.html"), marketingHtml(code));
}

const urls = [];
for (const code of locales.active) {
  urls.push(pageUrl(code, "home"), pageUrl(code, "privacy"), pageUrl(code, "marketing"));
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .map((url) => {
    const page = url.includes("/privacy.html")
      ? "privacy"
      : url.includes("/marketing/")
        ? "marketing"
        : "home";
    const alts = locales.active
      .map((code) => `    <xhtml:link rel="alternate" hreflang="${info(code).htmlLang}" href="${pageUrl(code, page)}" />`)
      .concat([`    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(DEFAULT, page)}" />`])
      .join("\n");
    return `  <url>\n    <loc>${url}</loc>\n${alts}\n  </url>`;
  })
  .join("\n")}
  <url>
    <loc>${SITE}/llms.txt</loc>
  </url>
</urlset>
`;
write(join(dist, "sitemap.xml"), sitemap);

write(
  join(dist, "robots.txt"),
  `User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: GPTBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: Claude-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Perplexity-User
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE}/sitemap.xml
# LLMs: ${SITE}/llms.txt
`,
);

write(
  join(dist, "llms.txt"),
  `# CiteRight — Citation & Bibliography Generator

> ${catalogs.en.llmsSummary}

CiteRight formats sources a person enters. It does not generate essays or disguise machine-written work.

- App: ${SITE}/
- Marketing: ${SITE}/marketing/
- Privacy: ${SITE}/privacy.html
- Locales: ${locales.active.map((code) => pageUrl(code, "home")).join(", ")}
- Machine index: ${SITE}/index.json
`,
);

write(
  join(dist, "index.json"),
  JSON.stringify(
    {
      name: "CiteRight",
      alternateName: "Citation & Bibliography Generator",
      url: `${SITE}/`,
      description: catalogs.en.llmsSummary,
      locales: locales.active,
      pages: {
        home: locales.active.map((code) => pageUrl(code, "home")),
        privacy: locales.active.map((code) => pageUrl(code, "privacy")),
        marketing: locales.active.map((code) => pageUrl(code, "marketing")),
      },
    },
    null,
    2,
  ) + "\n",
);

console.log(`localized ${locales.active.length} locales into ${dist}`);
