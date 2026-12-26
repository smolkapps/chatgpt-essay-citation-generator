import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import {
  applyDocumentLocale,
  interpolate,
  loadMessages,
  localeFromPath,
  localeInfo,
  type LocaleInfo,
  type MessageKey,
  type Messages,
} from "./catalog";

interface I18nValue {
  locale: string;
  info: LocaleInfo;
  messages: Messages;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = localeFromPath(
    typeof window === "undefined" ? "/" : window.location.pathname,
  );
  const info = localeInfo(locale);
  const messages = loadMessages(locale);

  useEffect(() => {
    applyDocumentLocale(locale);
    document.title = messages.metaTitle;
  }, [locale, messages.metaTitle]);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      info,
      messages,
      t: (key, vars) => interpolate(messages[key], vars),
    }),
    [locale, info, messages],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
