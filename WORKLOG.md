# Worklog

## 2027-01-02 — 23-locale native localization review, hardening, and release

Goal: reconcile all 22 non-English catalogs against the latest `en.json` updates (`fe66d1a`), run native-speaker Pass-2 localization reviews across all 22 locales plus independent adversarial canary audits across 9 diverse locales (`ar`, `my`, `de`, `he`, `ja`, `zh-Hant`, `hi`, `ru`, `es-MX`), harden accessibility/RTL/SEO/404 behavior without touching `src/lib/` citation engines, verify across all 23 locales in Headless Chrome, and deploy live.

Actions and fixes:
- Reconciled all 22 non-English catalogs (`src/i18n/messages/*.json`) with updated English facts (plain-text export, IEEE list ordering, omitted Chicago/IEEE book publication places, APA/IEEE capitalization guidance, and Umami analytics disclosure) and applied native-speaker editorial passes across every locale.
- Eliminated RTL bidi bleed in Arabic and Hebrew (`\u2066...\u2069` around Latin tokens in text/titles and `<bdi dir="ltr">` on static pages, `<noscript>` headings, and inline citation `<code>` snippets), removed Hebrew gender slashes, removed Burmese Zawgyi/guillemets/Myanmar-digit regressions, kept Taiwan academic terminology in `zh-Hant`, distinguished `es` vs `es-MX`, and localized Ukrainian/Polish bibliography list headings.
- Hardened static post-build output (`scripts/postbuild-i18n.mjs` and `scripts/check-built-site.mjs`): added localized `WebApplication` JSON-LD, complete OG/Twitter/sitemap metadata across all static pages, a Two-Tier Governing-Law English notice on all 22 non-English `privacy.html` pages, and localized `noindex` zero-analytics `404.html` pages for all 23 locales (plus progressive locale localization on root `404.html`, excluded from `sitemap.xml`).
- Fixed UI accessibility and narrow/non-Latin layout defects: fixed `.skip-link` off-screen positioning, matched `SourceEditor` container input `aria-label` to its dynamic visible label, adjusted tall-script line heights, and widened/stacked `.author-row` inputs (`src/index.css`) so all 23 locales render without placeholder clipping on desktop (`1440×900`) and mobile (`390×844`).
- Added regression tests in `src/i18n/__tests__/i18n.test.ts` and `src/__tests__/App.test.tsx`. Left `src/lib/` citation engines untouched.

Checks: `npm run typecheck`, `npm test` (11 files, 204/204 passed), `npm run build` (`check-built-site.mjs` passed for 23 locales), and Headless Chrome verification across all 23 locales (desktop light + mobile dark, interactive 5-style citation generation, privacy, marketing, static/dynamic 404: 0 issues).
Next: commit, fast-forward push to `origin/main`, back up live site, deploy built `dist/`, and verify public HTTPS endpoints.

## 2026-12-26 — Release CiteRight

Goal: make the live citation tool usable, findable, and honest about price. Stay free. Accuracy before promotion.

Work is on branch `monetize/citeright-20261226` from `origin/main` `58336fe`.
The main checkout was left untouched.
A live-site backup was taken before any release.

### Live first-visit journey (2026-12-26)

Worked: empty state, example sources, MLA/APA/Chicago/IEEE switching, copy all, add a book, reload persistence, Spanish route, Arabic RTL, marketing, privacy, mobile examples, smolkapps.com alias.

Broken or missing:
- App home never shows the hub name CiteRight.
- App home has no Privacy or How it works link.
- Unknown paths return HTTP 200 with the app shell.
- APA sentence case turns a leading acronym into title case: live example `Mla formatting and style guide`.
- Hub card omits IEEE and still says “Generate MLA, APA, and Chicago citations”.

Money: stay free. Commodity citation formatters are free; the hub card already promises no paywall; there is no paid feature worth charging students for.

Fixes in this worktree:
- App h1/title/manifest use CiteRight so the hub name matches the tool.
- Footer links to How it works and Privacy.
- APA and IEEE sentence case converts headline-case titles. Capitals the user already typed are kept in the cases listed below, including multi-part hyphenated names such as Port-au-Prince.
- Privacy discloses visit counts and some button clicks; footer no longer claims the page runs entirely offline.
- Home-screen icons from the earlier icon repair are kept in `public/`.
- Example URL points at the live Purdue MLA guide page.
- Formatters: DOI normalization, MLA journal DOI comma and 737-38, IEEE day and Accessed date, IEEE list order, APA no-author title-first, no invented in-text pages from ranges.
- Public copy scoped to “source list is never uploaded” and discloses plain text, IEEE list order, omitted place of publication, and the need to check names in APA and IEEE titles.
- Thai privacy text uses Thai wording.
- IEEE web pages print a DOI when the URL is a doi.org link.
- Meta descriptions no longer say every style produces a sorted list.
- og.png regenerated at 1200×630.

- APA and IEEE article and web titles keep a typed surname after an initial, such as V. S. Naipaul, J.R.R. Tolkien, and A.M. Turing, and keep E. coli as typed. MLA, Chicago, and IEEE book titles still apply title case, so E. coli can become E. Coli.
- Headline titles whose hyphenated words have a lowercase second part, such as Meta-analysis of Randomized Trials, convert to sentence case.
- Headline titles with a lowercase first hyphen part, such as omega-3 Fatty Acids, also convert to sentence case.
- MLA and Chicago keep the typed case of added prepositions such as behind, around, before, and under when the title is already in headline case.
- MLA and Chicago keep capital initials such as A. and quoted title starts such as "The Yellow Wallpaper".
- Marketing copy now says headline-case titles can be converted, and that names should be checked. Titles typed entirely in capitals stay as typed, except a lone A may become a.
- APA and IEEE keep hyphenated proper names such as Anglo-Saxon and Bose-Einstein, and leave a typed lowercase i in titles such as Ogniem i mieczem.
- MLA and Chicago keep journal abbreviations such as Proc. of and Bd. of, and capitalize added prepositions when the title is not already in headline case.
- A subtitle after a colon keeps its first capital, including From, In, and By.
- At the start of an APA or IEEE title, ordinary hyphenated compounds lowercase, including multi-part compounds such as Peer-to-Peer, End-to-End, Face-to-Face, Over-the-Counter, and One-on-One. Known proper-name compounds such as Anti-American, African-American, and Navier-Stokes keep their capitals. Multi-part place and character names such as Aix-en-Provence, Stratford-upon-Avon, Stoke-on-Trent, and Winnie-the-Pooh keep their typed capitals.
- Mid-title, typed capitals in hyphenated names such as Anglo-Saxon, Anti-Semitism, African-American, Navier-Stokes, Port-au-Prince, Stratford-upon-Avon, and Winnie-the-Pooh are kept when the first and last parts were typed with capitals and the last part is not an ordinary ending. Ordinary mid-title compounds such as Well-being and Long-term lowercase in APA. A name before an ordinary ending, such as Twitter-Based, keeps the typed first half and lowercases the ending.
- After a period, question mark, exclamation mark, or dash, MLA and Chicago keep the typed case of small words. APA and IEEE capitalize a typed capital after those marks.
- Names after Mt., Ft., Rev., Sgt., and Gen. keep their capitals in APA. Function words such as that, when, why, and situ do not stop headline conversion.
- Russian, Ukrainian, Indonesian, Japanese, Vietnamese, and Burmese meta descriptions use the translated Chicago labels.
- APA and IEEE keep a typed capital after a lowercase hyphen prefix, such as al-Qaeda and post-Soviet.
- A leading Greek symbol such as β, µ, or γδ stays as typed, and the next Latin letter is capitalized.
- Slash compounds such as Attention-Deficit/Hyperactivity convert like hyphenated compounds. Mid-title slashed names such as Israeli/Palestinian keep their capitals.
- Lowercase species or Latin words after a capitalized word, such as pylori or aeruginosa, do not stop headline conversion. Common English lowercase words such as great still do.
- Headline detection splits slash compounds, ignores bracketed descriptions, and skips edition words such as tenth and revised.
- APA and IEEE keep names in sentence-case titles such as Napoleon's invasion of Russia. A lowercase species name still allows conversion when it follows a known genus or has a Latin-looking ending. MLA, Chicago, and IEEE book titles keep letter-and-number tokens such as A2.
- APA and IEEE keep names in sentence-case titles such as Gun violence in the United States. Headline case is judged separately on each side of a colon. A typed capital after U.S. is kept for institution names such as Supreme Court. Software names, species names, and tokens with digits such as lme4 do not by themselves stop conversion. The first word after a spaced dash is capitalized.
- APA and IEEE keep the first half of hyphenated names and element symbols such as Fe-Based and Africa-Centered. Headline titles with lowercase due, including, or based still convert. MLA and Chicago leave single accented words such as à and è lowercase mid-title. Unicode hyphens such as U+2010 are treated like ordinary hyphens.
- APA and IEEE lowercase ordinary mid-title compounds such as Genome-wide and Population-based. All-capital hyphenated words such as TUBERCLE-FREE stay as typed. X-Ray at the start of a title becomes X-ray. Mid-title, Post-World keeps the capital on World. A headline title with lowercase other, such as My Family and other Animals, still converts.
- APA and IEEE keep multi-part hyphenated names such as Port-au-Prince, Stoke-on-Trent, Aix-en-Provence, and Saint-Germain-des-Prés. A typed capital after U.S. or U.N. is kept unless the next word is an ordinary noun such as economy. Sentence-case titles such as Venomous creatures of Australia and The philosophy of Hegel keep the names the user typed.
- APA and IEEE lowercase ordinary multi-part compounds at the start of a title or subtitle, such as Peer-to-Peer, Layer-by-Layer, Close-to-Practice, Over-the-Counter, and One-on-One. A typed capital after D.C. is kept for names such as Circuit.
- APA and IEEE keep letter-hyphen names such as D-Day, X-Files, X-Men, U-Net, S-Class, and 4H-SiC. At the start of a title, ordinary letter-hyphen compounds such as X-Ray, E-Commerce, C-Reactive, T-Cell, and B-Cell become X-ray, E-commerce, C-reactive, T-cell, and B-cell. Mid-title, T-Cell can stay as typed, the same as the previous release. Sentence-case titles such as A history of D-Day keep the typed capitals.
- APA and IEEE keep mid-title place names such as Clacton-on-Sea, Berwick-on-Tweed, and Barrow-in-Furness. At the start of a title, unlisted two-part compounds such as Protein-Protein become Protein-protein.
- APA and IEEE keep mid-title names such as Port-of-Spain, Cape-to-Cairo, Bourton-on-the-Water, and Time-Life. Known ordinary compounds such as Point-of-Care, Coast-to-Coast, and State-of-the-Art still lowercase. Headline titles with lowercase concerning, regarding, amongst, according, or notwithstanding still convert.
- At the start of a title or subtitle, unlisted multi-part compounds lowercase unless they appear in `KNOWN_PROPER_COMPOUNDS`, use an unambiguous place-name joiner (`upon`, `sur`, `super`, `am`), or combine a Romance joiner (`de`, `du`, `des`, `la`, `le`, `les`, `en`, `au`, `aux`, `da`, `di`, `del`) with a geographic prefix (`Saint`, `Notre`, `Port`, `Aix`, `Val`, `Île`, `Rio`, etc.). As a result, unlisted ordinary and loan compounds lowercase at title/subtitle start (including Pay-as-you-go, Hit-or-miss, Single-cell-RNA, COVID-19-related, Cri-du-chat, Café-au-lait, Auto-da-fé, Chemin-de-fer, Pot-au-feu, Vol-au-vent, Arc-en-ciel, Croix-de-guerre, Cul-de-sacs, and Fin-de-siècle's), while place names such as Stratford-upon-Avon, Boulogne-sur-Mer, Frankfurt-am-Main, Port-au-Prince, Port-of-Spain, Aix-en-Provence, Saint-Germain-des-Prés, Val-de-Marne, and Île-de-France keep their capitals. Listed ordinary French-derived compounds (`Fin-de-siècle`, `Mise-en-scène`, `Cul-de-sac`, `Cri-du-chat`, `Café-au-lait`, etc.) and `*-in-law`/`*-in-chief` compounds also lowercase mid-title (with NFC normalization and possessive stripping). Numbered prefixes such as `1.` and `Vol. 2.` start a new APA sentence so the following compound keeps its initial capital (`1. Fin-de-siècle gothic`, `1. Peer-to-peer lending`).
- Sentence-case titles with short lowercase English words (such as `Is this France?` or `Who sees Rome?`) keep typed proper nouns instead of mistaking short words for scientific tokens. Unambiguous lowercase prepositions and conjunctions such as `whether` and `considering` do not block headline conversion.
- Dismissing the native Web Share sheet (`AbortError`) no longer overwrites the clipboard (covered by unit test). The remove-author icon button uses an inline `aria-hidden` SVG rather than raw `✕` text. `marketing/demo/demo.json` uses the CiteRight brand name and scoped plain-text/localStorage notes.

Checks: unit tests, production build, staged first-visit journey, and five first-visit personas. Do not publish until the independent review is closed.

## 2026-12-25 — 23-locale CiteRight internationalization

Goal: localize the citation generator UI and marketing/privacy pages into 23 locales, keep official citation output syntax, and deploy the subdomain build.
Local `main` had diverged from `origin/main` (local demo-script commit vs. the published IEEE/Chicago work). Fast-forward was impossible, so the tree was reset to `origin/main` and the untracked `marketing/demo` files were kept.
Implemented runtime catalogs, path locales, RTL/tall-script CSS, hreflang, sitemap, `/llms.txt`, and `/index.json`. Citation strings stay LTR and style-standard.
Checks: unit tests and production build.
Next: commit, ff-only push, publish the built site, verify live `/`, `/ar/`, `/he/`, `/zh-Hant/`, `/my/`, `/llms.txt`, `/index.json`.

## 2026-10-16 — CI migration

Goal: run CI with a simple hosted rollback.
Changed only runner selection; original triggers, job names and test/build steps remain.
Same-repository revisions use the dedicated serial runner; public fork PRs retain free hosted Ubuntu validation.
A repository setting can restore hosted Ubuntu execution.
Structural YAML comparison passed. Actual migration run is queued for local validation.
Next: inspect the actual CI result; retain existing failures separately from runtime setup failures.
