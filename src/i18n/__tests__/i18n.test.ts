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
    expect(blob).not.toMatch(/软件|数据|视频|设置|参考文献/);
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
