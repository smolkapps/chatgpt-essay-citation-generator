import { useEffect, useMemo, useRef, useState } from "react";
import { LanguageSwitcher } from "./components/LanguageSwitcher";
import { SourceEditor } from "./components/SourceEditor";
import { localePath } from "./i18n/catalog";
import { useI18n } from "./i18n/I18nContext";
import {
  STYLES,
  bibliographyToText,
  buildBibliography,
  formatOneAt,
} from "./lib/engine";
import { exampleSources } from "./lib/examples";
import {
  emptySource,
  loadSources,
  loadStyle,
  saveSources,
  saveStyle,
} from "./lib/store";
import type { CitationStyle, Source } from "./lib/types";
import { validateSource } from "./lib/util";

/** Copy text to the clipboard, with a fallback for older/insecure contexts. */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const STYLE_LABEL_KEYS = {
  mla: "styleMla",
  apa: "styleApa",
  chicago: "styleChicago",
  "chicago-ad": "styleChicagoAd",
  ieee: "styleIeee",
} as const;

const STYLE_EDITION_KEYS = {
  mla: "editionMla",
  apa: "editionApa",
  chicago: "editionChicago",
  "chicago-ad": "editionChicagoAd",
  ieee: "editionIeee",
} as const;

function listHeadingKey(style: CitationStyle) {
  if (style === "mla") return "headingWorksCited" as const;
  if (style === "chicago") return "headingBibliography" as const;
  return "headingReferences" as const;
}

export default function App() {
  const { t, messages, locale } = useI18n();
  const [sources, setSources] = useState<Source[]>(() => loadSources());
  const [style, setStyle] = useState<CitationStyle>(() => loadStyle());
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    saveSources(sources);
  }, [sources]);
  useEffect(() => {
    saveStyle(style);
  }, [style]);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const styleMeta = STYLES.find((s) => s.id === style)!;
  const usesFootnotes = style === "chicago";
  const listHeading = t(listHeadingKey(style));

  const bibliography = useMemo(
    () => buildBibliography(sources, style),
    [sources, style],
  );

  const updateSource = (id: string, next: Source) =>
    setSources((prev) => prev.map((s) => (s.id === id ? next : s)));
  const removeSource = (id: string) =>
    setSources((prev) => prev.filter((s) => s.id !== id));
  const addSource = () => setSources((prev) => [...prev, emptySource()]);
  const loadExamples = () => setSources((prev) => [...prev, ...exampleSources()]);
  const clearAll = () => {
    const n = sources.length;
    const prompt =
      n === 1 ? t("confirmClearOne") : t("confirmClearMany", { count: n });
    if (window.confirm(prompt)) {
      setSources([]);
    }
  };

  const flash = (key: string) => {
    setCopied(key);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(
      () => setCopied((c) => (c === key ? null : c)),
      1800,
    );
  };

  const copy = async (text: string, key: string) => {
    if (await copyToClipboard(text)) flash(key);
  };

  const share = async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: document.title,
          text: messages.shareText,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        // sharing failed or is unavailable — fall back to copying the link
      }
    }
    await copy(url, "__share__");
  };

  const fullList = bibliographyToText(sources, style);

  const downloadList = () => {
    const heading = styleMeta.listHeading.toLowerCase().replace(/\s+/g, "-");
    const blob = new Blob([`${styleMeta.listHeading}\n\n${fullList}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${heading}-${style}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const taglineParts = messages.tagline.split("{own}");

  return (
    <div className="app">
      <a className="skip-link" href="#sources">
        {t("skipToSources")}
      </a>
      <header className="app__header">
        <div>
          <h1>{t("heading")}</h1>
          <p className="tagline">
            {taglineParts[0]}
            <strong>{t("taglineOwn")}</strong>
            {taglineParts[1] ?? ""}
          </p>
        </div>
        <div className="app__header-actions">
          <LanguageSwitcher />
          <button type="button" className="btn" onClick={share}>
            {copied === "__share__" ? t("linkCopied") : t("share")}
          </button>
        </div>
      </header>

      <aside className="notice" role="note">
        <strong>{t("noticeStrong")}</strong> {t("noticeBody")}
      </aside>

      <section className="style-bar" aria-label={t("styleLabel")}>
        <span className="style-bar__label" id="style-label">
          {t("styleLabel")}
        </span>
        <div className="segmented" role="radiogroup" aria-labelledby="style-label">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={style === s.id}
              className={style === s.id ? "segmented__btn is-active" : "segmented__btn"}
              onClick={() => setStyle(s.id)}
            >
              {t(STYLE_LABEL_KEYS[s.id])}
              <small>{t(STYLE_EDITION_KEYS[s.id])}</small>
            </button>
          ))}
        </div>
      </section>

      <main className="columns">
        <section className="col col--sources" id="sources" aria-label={t("sourcesHeading", { count: sources.length })}>
          <div className="col__head">
            <h2>{t("sourcesHeading", { count: sources.length })}</h2>
            <div className="col__actions">
              {sources.length > 0 && (
                <button type="button" className="btn btn--danger" onClick={clearAll}>
                  {t("clearAll")}
                </button>
              )}
              <button type="button" className="btn btn--primary" onClick={addSource}>
                {t("addSource")}
              </button>
            </div>
          </div>

          {sources.length === 0 && (
            <div className="empty-state">
              <p className="empty">{t("emptySources")}</p>
              <button
                type="button"
                className="btn"
                onClick={loadExamples}
                data-umami-event="try-examples"
              >
                {t("tryExamples")}
              </button>
            </div>
          )}

          <ol className="source-list">
            {sources.map((s) => (
              <li key={s.id}>
                <SourceEditor
                  source={s}
                  issues={validateSource(s)}
                  onChange={(next) => updateSource(s.id, next)}
                  onRemove={() => removeSource(s.id)}
                />
              </li>
            ))}
          </ol>
        </section>

        <section className="col col--output" aria-label={listHeading}>
          <div className="col__head">
            <h2>{listHeading}</h2>
            {bibliography.length > 0 && (
              <div className="col__actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => copy(fullList, "__all__")}
                  data-umami-event="copy-all"
                >
                  {copied === "__all__" ? t("copied") : t("copyAll")}
                </button>
                <button type="button" className="btn" onClick={downloadList}>
                  {t("downloadTxt")}
                </button>
              </div>
            )}
          </div>

          {bibliography.length === 0 ? (
            <p className="empty">
              {t("emptyOutput", {
                heading: listHeading,
                kind: usesFootnotes ? t("kindFootnote") : t("kindInText"),
              })}
            </p>
          ) : (
            <ul className="bib-list">
              {bibliography.map(({ source, text }, i) => {
                const formatted = formatOneAt(source, style, i + 1);
                return (
                  <li className="bib-item" key={source.id}>
                    <p className="bib-item__entry" dir="ltr">
                      {text}
                    </p>
                    <div className="bib-item__intext">
                      <span className="bib-item__intext-label">
                        {usesFootnotes ? t("footnote") : t("inText")}
                      </span>
                      <code dir="ltr">
                        <bdi dir="ltr">{formatted.inText}</bdi>
                      </code>
                      {formatted.inTextNarrative && (
                        <>
                          <span className="bib-item__intext-label">{t("narrative")}</span>
                          <code dir="ltr">
                            <bdi dir="ltr">
                              {style === "apa"
                                ? formatted.inTextNarrative
                                : `${formatted.inTextNarrative} (…)`}
                            </bdi>
                          </code>
                        </>
                      )}
                    </div>
                    <div className="bib-item__actions">
                      <button
                        type="button"
                        className="btn btn--small"
                        onClick={() => copy(text, `${source.id}-bib`)}
                      >
                        {copied === `${source.id}-bib` ? t("copied") : t("copyEntry")}
                      </button>
                      <button
                        type="button"
                        className="btn btn--small"
                        onClick={() => copy(formatted.inText, `${source.id}-it`)}
                      >
                        {copied === `${source.id}-it`
                          ? t("copied")
                          : usesFootnotes
                            ? t("copyFootnote")
                            : t("copyInText")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <div role="status" aria-live="polite" className="visually-hidden">
        {copied === "__share__"
          ? t("linkCopiedClipboard")
          : copied
            ? t("copiedClipboard")
            : ""}
      </div>

      <footer className="app__footer">
        <p>{t("footer")}</p>
        <p className="app__footer-links">
          <a href={localePath(locale, "marketing")}>{t("footerHow")}</a>
          {" · "}
          <a href={localePath(locale, "privacy")}>{t("footerPrivacy")}</a>
        </p>
      </footer>
    </div>
  );
}
