import { useId } from "react";
import { useI18n } from "../i18n/I18nContext";
import { issueMessageKey } from "../i18n/issues";
import type { Person, Source, SourceType, ValidationIssue } from "../lib/types";

interface Props {
  source: Source;
  issues: ValidationIssue[];
  onChange: (next: Source) => void;
  onRemove: () => void;
}

const TYPE_OPTIONS: ReadonlyArray<{
  value: SourceType;
  labelKey: "typeBook" | "typeJournal" | "typeWebsite" | "typeNewspaper";
}> = [
  { value: "book", labelKey: "typeBook" },
  { value: "journal", labelKey: "typeJournal" },
  { value: "website", labelKey: "typeWebsite" },
  { value: "newspaper", labelKey: "typeNewspaper" },
];

function fieldsFor(type: SourceType): ReadonlySet<keyof Source> {
  const common = new Set<keyof Source>(["title", "year"]);
  switch (type) {
    case "book":
      return new Set([...common, "publisher"]);
    case "journal":
      return new Set([...common, "container", "volume", "issue", "pages", "doi", "url"]);
    case "newspaper":
      return new Set([...common, "container", "pages", "publishedDate", "url"]);
    case "website":
      return new Set([...common, "container", "url", "publishedDate", "accessed"]);
  }
}

export function SourceEditor({ source, issues, onChange, onRemove }: Props) {
  const { t } = useI18n();
  const baseId = useId();
  const show = fieldsFor(source.type);

  const set = <K extends keyof Source>(key: K, value: Source[K]) =>
    onChange({ ...source, [key]: value });

  const setAuthor = (i: number, patch: Partial<Person>) => {
    const authors = source.authors.map((a, idx) => (idx === i ? { ...a, ...patch } : a));
    onChange({ ...source, authors });
  };
  const addAuthor = () =>
    onChange({ ...source, authors: [...source.authors, { family: "", given: "" }] });
  const removeAuthor = (i: number) =>
    onChange({ ...source, authors: source.authors.filter((_, idx) => idx !== i) });

  const issueFor = (field: ValidationIssue["field"]) => {
    const issue = issues.find((x) => x.field === field);
    return issue ? t(issueMessageKey(issue)) : undefined;
  };

  return (
    <fieldset className="source-editor" data-testid="source-editor">
      <div className="source-editor__head">
        <label className="field field--type">
          <span>{t("sourceType")}</span>
          <select
            aria-label={t("sourceType")}
            value={source.type}
            onChange={(e) => set("type", e.target.value as SourceType)}
          >
            {TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn btn--danger"
          aria-label={t("removeSource")}
          onClick={onRemove}
        >
          {t("remove")}
        </button>
      </div>

      <fieldset className="authors">
        <legend>{t("authors")}</legend>
        {source.authors.map((a, i) => (
          <div className="author-row" key={`${baseId}-author-${i}`}>
            <input
              aria-label={t("authorLastAria", { n: i + 1 })}
              placeholder={t("lastName")}
              value={a.family}
              onChange={(e) => setAuthor(i, { family: e.target.value })}
            />
            <input
              aria-label={t("authorFirstAria", { n: i + 1 })}
              placeholder={t("firstNames")}
              value={a.given ?? ""}
              onChange={(e) => setAuthor(i, { given: e.target.value })}
            />
            <input
              aria-label={t("authorSuffixAria", { n: i + 1 })}
              className="input--suffix"
              placeholder={t("suffix")}
              value={a.suffix ?? ""}
              onChange={(e) => setAuthor(i, { suffix: e.target.value })}
            />
            {source.authors.length > 1 && (
              <button
                type="button"
                className="btn btn--small"
                aria-label={t("removeAuthorAria", { n: i + 1 })}
                onClick={() => removeAuthor(i)}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            )}
          </div>
        ))}
        <button type="button" className="btn btn--small" onClick={addAuthor}>
          {t("addAuthor")}
        </button>
        <label className="field">
          <span>{t("organization")}</span>
          <input
            aria-label={t("organizationAria")}
            placeholder={t("organizationPlaceholder")}
            value={source.organization ?? ""}
            onChange={(e) => set("organization", e.target.value)}
          />
        </label>
        {issueFor("author") && <p className="hint">{issueFor("author")}</p>}
      </fieldset>

      <label className="field">
        <span>{source.type === "book" ? t("titleBook") : t("title")}</span>
        <input
          aria-label={t("titleAria")}
          placeholder={t("titlePlaceholder")}
          value={source.title}
          onChange={(e) => set("title", e.target.value)}
        />
        {issueFor("title") && <p className="hint hint--error">{issueFor("title")}</p>}
      </label>

      {show.has("container") && (
        <label className="field">
          <span>
            {source.type === "journal"
              ? t("journalName")
              : source.type === "newspaper"
                ? t("newspaperName")
                : t("websiteName")}
          </span>
          <input
            aria-label={t("containerAria")}
            value={source.container ?? ""}
            onChange={(e) => set("container", e.target.value)}
          />
          {issueFor("container") && <p className="hint">{issueFor("container")}</p>}
        </label>
      )}

      <div className="field-grid">
        {show.has("year") && (
          <label className="field">
            <span>{t("year")}</span>
            <input
              aria-label={t("yearAria")}
              placeholder="2024"
              inputMode="numeric"
              dir="ltr"
              value={source.year ?? ""}
              onChange={(e) => set("year", e.target.value)}
            />
            {issueFor("year") && <p className="hint">{issueFor("year")}</p>}
          </label>
        )}
        {show.has("publisher") && (
          <label className="field">
            <span>{t("publisher")}</span>
            <input
              aria-label={t("publisherAria")}
              value={source.publisher ?? ""}
              onChange={(e) => set("publisher", e.target.value)}
            />
            {issueFor("publisher") && <p className="hint">{issueFor("publisher")}</p>}
          </label>
        )}
        {show.has("volume") && (
          <label className="field">
            <span>{t("volume")}</span>
            <input
              aria-label={t("volumeAria")}
              dir="ltr"
              value={source.volume ?? ""}
              onChange={(e) => set("volume", e.target.value)}
            />
          </label>
        )}
        {show.has("issue") && (
          <label className="field">
            <span>{t("issue")}</span>
            <input
              aria-label={t("issueAria")}
              dir="ltr"
              value={source.issue ?? ""}
              onChange={(e) => set("issue", e.target.value)}
            />
          </label>
        )}
        {show.has("pages") && (
          <label className="field">
            <span>{t("pages")}</span>
            <input
              aria-label={t("pagesAria")}
              placeholder="12-34"
              dir="ltr"
              value={source.pages ?? ""}
              onChange={(e) => set("pages", e.target.value)}
            />
          </label>
        )}
        {show.has("publishedDate") && (
          <label className="field">
            <span>{t("publicationDate")}</span>
            <input
              aria-label={t("publicationDateAria")}
              type="date"
              dir="ltr"
              value={source.publishedDate ?? ""}
              onChange={(e) => set("publishedDate", e.target.value)}
            />
          </label>
        )}
        {show.has("accessed") && (
          <label className="field">
            <span>{t("dateAccessed")}</span>
            <input
              aria-label={t("dateAccessedAria")}
              type="date"
              dir="ltr"
              value={source.accessed ?? ""}
              onChange={(e) => set("accessed", e.target.value)}
            />
          </label>
        )}
        {show.has("doi") && (
          <label className="field">
            <span>{t("doi")}</span>
            <input
              aria-label={t("doiAria")}
              placeholder="10.1000/xyz123"
              dir="ltr"
              value={source.doi ?? ""}
              onChange={(e) => set("doi", e.target.value)}
            />
          </label>
        )}
        {show.has("url") && (
          <label className="field field--wide">
            <span>{t("url")}</span>
            <input
              aria-label={t("urlAria")}
              placeholder="https://example.com/article"
              dir="ltr"
              value={source.url ?? ""}
              onChange={(e) => set("url", e.target.value)}
            />
            {issueFor("url") && <p className="hint">{issueFor("url")}</p>}
          </label>
        )}
      </div>
    </fieldset>
  );
}
