import { ACTIVE_LOCALES, LOCALES, localePath } from "../i18n/catalog";
import { useI18n } from "../i18n/I18nContext";

export function LanguageSwitcher() {
  const { locale, t } = useI18n();

  return (
    <label className="lang-switch">
      <svg
        className="lang-switch__globe"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        />
      </svg>
      <span className="visually-hidden">{t("langLabel")}</span>
      <select
        aria-label={t("langLabel")}
        value={locale}
        onChange={(event) => {
          const next = event.target.value;
          if (!ACTIVE_LOCALES.includes(next) || next === locale) return;
          window.location.assign(localePath(next));
        }}
      >
        {LOCALES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.native}
          </option>
        ))}
      </select>
    </label>
  );
}
