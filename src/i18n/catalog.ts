import localesFile from "./locales.json";
import en from "./messages/en.json";

export type Messages = typeof en;
export type MessageKey = keyof Messages;
export type LocaleCode = (typeof localesFile.active)[number];

export interface LocaleInfo {
  code: string;
  native: string;
  en: string;
  dir: "ltr" | "rtl";
  htmlLang: string;
  og: string;
}

export const SITE_ORIGIN = localesFile.site;
export const DEFAULT_LOCALE = localesFile.default;
export const LOCALES = localesFile.locales as LocaleInfo[];
export const ACTIVE_LOCALES = localesFile.active as string[];

const catalogs = import.meta.glob<{ default: Messages }>("./messages/*.json", {
  eager: true,
});

export function localeFromPath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "") || "/";
  const first = trimmed.split("/").filter(Boolean)[0] ?? "";
  if (ACTIVE_LOCALES.includes(first) && first !== DEFAULT_LOCALE) return first;
  return DEFAULT_LOCALE;
}

export function localeInfo(code: string): LocaleInfo {
  return LOCALES.find((item) => item.code === code) ?? LOCALES[0];
}

export function localePath(
  code: string,
  page: "home" | "privacy" | "marketing" = "home",
): string {
  const prefix = code === DEFAULT_LOCALE ? "" : `/${code}`;
  if (page === "privacy") return `${prefix}/privacy.html`;
  if (page === "marketing") return `${prefix}/marketing/`;
  return prefix ? `${prefix}/` : "/";
}

export function loadMessages(code: string): Messages {
  const entry = catalogs[`./messages/${code}.json`];
  return entry?.default ?? en;
}

export function interpolate(
  template: string,
  vars: Record<string, string | number> = {},
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) =>
    vars[key] === undefined ? `{${key}}` : String(vars[key]),
  );
}

export function applyDocumentLocale(code: string): void {
  const info = localeInfo(code);
  document.documentElement.lang = info.htmlLang;
  document.documentElement.dir = info.dir;
}

export function isolateLtr(value: string): string {
  return `\u2066${value}\u2069`;
}
