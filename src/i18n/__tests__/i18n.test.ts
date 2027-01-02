import { describe, expect, it } from "vitest";
import { interpolate, localeFromPath, localePath } from "../catalog";
import locales from "../locales.json";
import en from "../messages/en.json";

const catalogs = import.meta.glob<Record<string, string>>("../messages/*.json", {
  eager: true,
  import: "default",
});

const PLACEHOLDER_RE = /\{[a-zA-Z0-9_]+\}/g;

function load(code: string): Record<string, string> {
  const catalog = catalogs[`../messages/${code}.json`];
  if (!catalog) throw new Error(`missing catalog ${code}`);
  return catalog;
}

describe("locale registry", () => {
  it("ships the 23 requested locales including RTL, Taiwan, and Burmese", () => {
    expect(locales.active).toHaveLength(23);
    expect(locales.active).toEqual(
      expect.arrayContaining(["en", "ar", "he", "zh-Hant", "zh-Hans", "my", "es-MX", "pt-BR"]),
    );
    expect(locales.locales.find((item) => item.code === "ar")?.dir).toBe("rtl");
    expect(locales.locales.find((item) => item.code === "he")?.dir).toBe("rtl");
  });
});

describe("catalog parity", () => {
  const english = load("en");
  const keys = Object.keys(english).sort();

  it("keeps every locale on the English key set with matching placeholders", () => {
    for (const code of locales.active) {
      const catalog = load(code);
      expect(Object.keys(catalog).sort(), code).toEqual(keys);
      for (const key of keys) {
        expect(catalog[key].trim().length, `${code}.${key}`).toBeGreaterThan(0);
        expect(
          [...(catalog[key].match(PLACEHOLDER_RE) ?? [])].sort(),
          `${code}.${key}`,
        ).toEqual([...(english[key].match(PLACEHOLDER_RE) ?? [])].sort());
      }
    }
  });

  it("keeps citation style tokens and official list syntax labels", () => {
    for (const code of locales.active) {
      const catalog = load(code);
      expect(catalog.styleMla).toMatch(/MLA/);
      expect(catalog.styleApa).toMatch(/APA/);
      expect(catalog.styleIeee).toMatch(/IEEE/);
      expect(catalog.doi).toMatch(/DOI/);
    }
  });

  it("uses Taiwan academic vocabulary in zh-Hant", () => {
    const catalog = load("zh-Hant");
    const blob = Object.values(catalog).join("\n");
    expect(blob).toMatch(/引文|參考文獻|學術論文/);
    expect(blob).not.toMatch(/软件|軟件|数据|數據|视频|視頻|设置|設置|标签页|扩展程序|重定向|默认|默認|参考文献|后缀|後綴/);
  });

  it("isolates Latin tokens inside RTL strings and avoids stray isolates in LTR locales", () => {
    for (const code of ["ar", "he"]) {
      const catalog = load(code);
      for (const [key, value] of Object.entries(catalog)) {
        const lri = (value.match(/\u2066/g) ?? []).length;
        const pdi = (value.match(/\u2069/g) ?? []).length;
        expect(lri, `${code}.${key} balanced isolates`).toBe(pdi);
        const withoutPlaceholders = value.replace(PLACEHOLDER_RE, "");
        if (!/[\u0590-\u06FF]/.test(withoutPlaceholders)) continue;
        const outsideIsolates = withoutPlaceholders.replace(/\u2066[^\u2069]*\u2069/g, "");
        expect(outsideIsolates, `${code}.${key} un-isolated Latin`).not.toMatch(/[A-Za-z]{2,}/);
      }
    }
    for (const code of locales.active) {
      if (code === "ar" || code === "he") continue;
      const blob = Object.values(load(code)).join("\n");
      expect(blob, `${code} stray RTL isolates`).not.toMatch(/[\u2066\u2069]/);
    }
  });

  it("avoids gender slashes in Hebrew, Zawgyi/guillemets in Burmese, and English headings in uk/pl", () => {
    const heBlob = Object.values(load("he")).join("\n");
    expect(heBlob).not.toMatch(/[\u0590-\u05FF]\/[\u0590-\u05FF]/);

    const myBlob = Object.values(load("my")).join("\n");
    expect(myBlob).not.toMatch(/[«»\u1040-\u1049\u105A-\u109F]/);

    for (const code of ["uk", "pl"]) {
      const catalog = load(code);
      expect(catalog.headingWorksCited).not.toBe("Works Cited");
      expect(catalog.headingReferences).not.toBe("References");
      expect(catalog.headingBibliography).not.toBe("Bibliography");
    }
  });

  it("keeps es and es-MX distinct and aligns footerHow with marketingHow across all locales", () => {
    const es = load("es");
    const esMx = load("es-MX");
    const diffs = keys.filter((k) => es[k] !== esMx[k]);
    expect(diffs.length).toBeGreaterThanOrEqual(20);
    expect(es.addSource).not.toBe(esMx.addSource);

    for (const code of locales.active) {
      const catalog = load(code);
      expect(catalog.footerHow.toLowerCase(), code).toBe(catalog.marketingHow.toLowerCase());
    }
  });
});

describe("locale routing helpers", () => {
  it("reads locale prefixes and builds page paths", () => {
    expect(localeFromPath("/")).toBe("en");
    expect(localeFromPath("/ar/")).toBe("ar");
    expect(localeFromPath("/zh-Hant/privacy.html")).toBe("zh-Hant");
    expect(localePath("en")).toBe("/");
    expect(localePath("he", "privacy")).toBe("/he/privacy.html");
    expect(localePath("my", "marketing")).toBe("/my/marketing/");
  });

  it("interpolates placeholders", () => {
    expect(interpolate(en.sourcesHeading, { count: 2 })).toContain("2");
  });
});
