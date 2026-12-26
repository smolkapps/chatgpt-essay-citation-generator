# Worklog

## 2026-12-25 — 23-locale CiteRight internationalization

Goal: localize the citation generator UI and marketing/privacy pages into 23 locales, keep official citation output syntax, and deploy the subdomain build.
Local `main` had diverged from `origin/main` (local demo-script commit vs. the published IEEE/Chicago work). Fast-forward was impossible, so the tree was reset to `origin/main` and the untracked `marketing/demo` files were kept.
Implemented runtime catalogs, path locales, RTL/tall-script CSS, hreflang, sitemap, `/llms.txt`, and `/index.json`. Citation strings stay LTR and style-standard.
Translation used the approved Nebius DeepSeek endpoint with bilingual-sandwich prompts. Burmese needed a two-batch retry after full-catalog timeouts.
Checks: `npm test` (135 passed) and `npm run build`.
Next: commit, ff-only push, rsync `dist/` to the Hetzner apps dir, verify live `/`, `/ar/`, `/he/`, `/zh-Hant/`, `/my/`, `/llms.txt`, `/index.json`.

## 2026-10-16 — Studio CI migration

Goal: run CI on the local Mac Studio with a simple hosted rollback.
Changed only runner selection; original triggers, job names and test/build steps remain.
Same-repository revisions use the dedicated serial Studio runner; public fork PRs retain free hosted Ubuntu validation.
Set repository variable `STUDIO_CI_UBUNTU_LATEST` to the JSON string `"ubuntu-latest"` to restore hosted execution.
Structural YAML comparison passed. Actual migration run is queued for local validation; final receipts and controller instructions are in `smolkapps/new-app-publisher-agent/tools/studio-ci/`.
Next: inspect the actual CI result; retain existing failures separately from runtime setup failures.
