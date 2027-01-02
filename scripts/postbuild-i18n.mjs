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

function formatBodyHtml(value, dir) {
  const escaped = escapeHtml(value);
  if (dir !== "rtl") return escaped;
  return escaped.replace(/\u2066([^\u2069]+)\u2069/g, '<bdi dir="ltr">$1</bdi>');
}

function safeJsonLd(data) {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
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
  const noscriptHeading =
    loc.dir === "rtl" && !msg.heading.includes("\u2066")
      ? `<bdi dir="ltr">${escapeHtml(msg.heading)}</bdi>`
      : formatBodyHtml(msg.heading, loc.dir);
  out = out.replace(
    /<h1>(?:Citation &amp; Bibliography Generator|CiteRight)<\/h1>/,
    `<h1>${noscriptHeading}</h1>`,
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
    `<p>${formatBodyHtml(msg.noscriptBody, loc.dir)}</p>`,
  );
  if (!out.includes('hreflang="x-default"')) {
    out = out.replace("</head>", `    ${hreflangTags("home")}\n  </head>`);
  }
  const jsonLd = safeJsonLd({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: msg.appName,
    alternateName: msg.metaTitle,
    description: msg.metaDescription,
    url: canonical,
    inLanguage: loc.htmlLang,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
  });
  const ldScript = `    <script type="application/ld+json">${jsonLd}</script>`;
  if (out.includes('type="application/ld+json"')) {
    out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ldScript.trim());
  } else {
    out = out.replace("</head>", `${ldScript}\n  </head>`);
  }
  return out;
}

function pageShell({ code, title, description, canonical, page, body }) {
  const loc = info(code);
  const msg = catalogs[code];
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
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="sitemap" href="/sitemap.xml" />
  <link rel="canonical" href="${canonical}" />
  ${hreflangTags(page)}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${escapeHtml(msg.appName)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${SITE}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(msg.ogImageAlt)}" />
  <meta property="og:locale" content="${loc.og}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${SITE}/og.png" />
  <meta name="twitter:image:alt" content="${escapeHtml(msg.ogImageAlt)}" />
  <style>
    :root { color-scheme: light dark; --bg:#f6f8fa; --text:#1c2128; --muted:#57606a; --accent:#1f6feb; --panel:#fff; --border:#d0d7de; }
    @media (prefers-color-scheme: dark) { :root { --bg:#0d1117; --text:#e6edf3; --muted:#9aa4b2; --accent:#2f81f7; --panel:#161b22; --border:#30363d; } }
    body { margin:0; font: 16px/1.5 ui-sans-serif, system-ui, sans-serif; background:var(--bg); color:var(--text);${tall} }
    main { max-width: 46rem; margin-inline: auto; padding: 40px 20px 64px; }
    a { color: var(--accent); }
    a.cta { display:inline-block; background:var(--accent); color:#fff; text-decoration:none; font-weight:700; padding:10px 16px; border-radius:10px; }
    p, li { color: var(--muted); text-align: start; }
    .banner { background: var(--panel); border: 1px solid var(--border); border-inline-start: 3px solid var(--accent); border-radius: 10px; padding: 0.85rem 1rem; margin: 0 0 1.25rem; }
    .banner p { margin: 0; font-size: 0.92rem; }
    .banner p + p { margin-top: 0.45rem; }
    bdi[dir="ltr"], code, .ltr { direction: ltr; unicode-bidi: isolate; }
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
  const loc = info(code);
  const msg = catalogs[code];
  const home = code === DEFAULT ? "/" : `/${code}/`;
  const banner =
    code === DEFAULT
      ? ""
      : `<aside class="banner" role="note">
      <p>${formatBodyHtml(msg.privacyGoverns, loc.dir)} <bdi dir="ltr"><a href="/privacy.html" hreflang="en">English</a></bdi></p>
      <p lang="en" dir="ltr">This translation is provided for convenience. In the event of any discrepancy, the <a href="/privacy.html" hreflang="en">English version</a> governs.</p>
    </aside>`;
  return pageShell({
    code,
    title: msg.privacyTitle,
    description: msg.privacyP1,
    canonical: pageUrl(code, "privacy"),
    page: "privacy",
    body: `${banner}
    <h1>${formatBodyHtml(msg.privacyTitle, loc.dir)}</h1>
    <p>${formatBodyHtml(msg.privacyP1, loc.dir)}</p>
    <p>${formatBodyHtml(msg.privacyP2, loc.dir)}</p>
    <p>${formatBodyHtml(msg.privacyP3, loc.dir)}</p>
    <p><a href="${home}">${formatBodyHtml(msg.privacyReturn, loc.dir)}</a></p>`,
  });
}

function marketingHtml(code) {
  const loc = info(code);
  const msg = catalogs[code];
  const home = code === DEFAULT ? "/" : `/${code}/`;
  const appHeading =
    loc.dir === "rtl" ? `<bdi dir="ltr">${escapeHtml(msg.appName)}</bdi>` : escapeHtml(msg.appName);
  return pageShell({
    code,
    title: msg.marketingTitle,
    description: msg.marketingLead,
    canonical: pageUrl(code, "marketing"),
    page: "marketing",
    body: `<h1>${appHeading}</h1>
    <p>${formatBodyHtml(msg.marketingLead, loc.dir)}</p>
    <p><a class="cta" href="${home}">${formatBodyHtml(msg.marketingCta, loc.dir)}</a></p>
    <h2>${formatBodyHtml(msg.marketingHow, loc.dir)}</h2>
    <p>${formatBodyHtml(msg.marketingHowBody, loc.dir)}</p>
    <p>${formatBodyHtml(msg.marketingKeep, loc.dir)}</p>
    <p>${formatBodyHtml(msg.marketingWho, loc.dir)}</p>
    <p><a href="${code === DEFAULT ? "/privacy.html" : `/${code}/privacy.html`}">${formatBodyHtml(msg.privacyTitle, loc.dir)}</a></p>`,
  });
}

function notFoundHtml(code) {
  const loc = info(code);
  const msg = catalogs[code];
  const prefix = code === DEFAULT ? "" : `/${code}`;
  const home = code === DEFAULT ? "/" : `/${code}/`;
  const titleAppName =
    loc.dir === "rtl" && !msg.appName.includes("\u2066")
      ? `\u2066${msg.appName}\u2069`
      : msg.appName;
  const tall =
    loc.htmlLang === "my" || loc.htmlLang === "th" || loc.htmlLang === "hi" || loc.htmlLang === "vi"
      ? " line-height:1.65;"
      : "";
  let localeScript = "";
  if (code === DEFAULT) {
    const map = {};
    for (const c of locales.active) {
      if (c === DEFAULT) continue;
      const ci = info(c);
      const cm = catalogs[c];
      map[c] = {
        l: ci.htmlLang,
        d: ci.dir,
        t: cm.notFoundTitle,
        a: ci.dir === "rtl" && !cm.appName.includes("\u2066") ? `\u2066${cm.appName}\u2069` : cm.appName,
        b: cm.notFoundBody,
        h: cm.notFoundHome,
      };
    }
    const serialized = JSON.stringify(map).replaceAll("<", "\\u003c");
    localeScript = `\n  <script>(function(){var m=${serialized};var p=(location.pathname.split("/")[1]||"");var e=m[p];if(!e)return;document.documentElement.lang=e.l;document.documentElement.dir=e.d;if(e.l==="my"||e.l==="th"||e.l==="hi"||e.l==="vi")document.body.style.lineHeight="1.65";document.title=e.t+" \\u00b7 "+e.a;var h1=document.getElementById("nf-title");var bp=document.getElementById("nf-body");var a=document.getElementById("nf-home");if(h1)h1.textContent=e.t;if(bp)bp.textContent=e.b;if(a){a.textContent=e.h;a.setAttribute("href","/"+p+"/");}})();</script>`;
  }
  return `<!doctype html>
<html lang="${loc.htmlLang}" dir="${loc.dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#1f6feb" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#0d1117" media="(prefers-color-scheme: dark)" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(msg.notFoundTitle)} · ${escapeHtml(titleAppName)}</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="canonical" href="${SITE}${prefix}/404.html" />
  <style>
    :root { color-scheme: light dark; --bg:#f6f8fa; --text:#1c2128; --muted:#57606a; --accent:#1f6feb; }
    @media (prefers-color-scheme: dark) { :root { --bg:#0d1117; --text:#e6edf3; --muted:#9aa4b2; --accent:#2f81f7; } }
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:var(--bg); color:var(--text); font:16px/1.5 ui-sans-serif, system-ui, sans-serif;${tall} }
    main { max-width:34rem; padding:2rem; text-align:center; }
    p { color:var(--muted); }
    a { color:var(--accent); }
    bdi[dir="ltr"] { direction:ltr; unicode-bidi:isolate; }
  </style>
</head>
<body>
  <main>
    <h1 id="nf-title">${formatBodyHtml(msg.notFoundTitle, loc.dir)}</h1>
    <p id="nf-body">${formatBodyHtml(msg.notFoundBody, loc.dir)}</p>
    <p><a id="nf-home" href="${home}">${formatBodyHtml(msg.notFoundHome, loc.dir)}</a></p>
  </main>${localeScript}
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
write(join(dist, "404.html"), notFoundHtml(DEFAULT));

for (const code of locales.active) {
  if (code === DEFAULT) continue;
  write(join(dist, code, "index.html"), localizeAppHtml(englishHtml, code));
  write(join(dist, code, "privacy.html"), privacyHtml(code));
  write(join(dist, code, "marketing", "index.html"), marketingHtml(code));
  write(join(dist, code, "404.html"), notFoundHtml(code));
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
