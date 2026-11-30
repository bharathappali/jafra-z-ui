# FIX-PLAN-3 — a11y fidelity and test hardening (F1–F12)

**Repo:** `jafra-z-ui` · **Branch:** `astryx-port` · **HEAD:** `b723fc3`

**Gate:** Persist this document, hand Stark its commit commands, then stop until Stark says go on F1. Cursor never runs `git commit` / `git push` / rebase / reset / PRs.

**Pins:** `@astryxdesign/*` **0.7.17**, `react`/`react-dom` **19.2.0**, `echarts` **5.5.1**, `vite` **6.3.5** (exact). Astryx props only from `node_modules/@astryxdesign/core/dist/**/*.d.ts`.

**Protected (unchanged unless noted):** [`charts/registry.js`](src/charts/registry.js), [`charts/lanes.js`](src/charts/lanes.js), [`kusma/harness.js`](src/kusma/harness.js), [`services/config.js`](src/services/config.js), `api/*`, [`incidents/model.js`](src/incidents/model.js), `chat/*`, [`views/shared.js`](src/views/shared.js). **F8 exception:** prefer [`IncidentsPage.jsx`](src/pages/IncidentsPage.jsx) / [`EChart.jsx`](src/ui/EChart.jsx) width merges; touch `lanes.js` only if that cannot fix 390 lane-label overlap, and keep the diff minimal.

**Discipline:** One task = one commit including that task’s CSS and tests (no CSS bundling across tasks; no implementation in a `test:`-only commit). After each task print exact `git add` / `git commit -sS -m "…"`. WCAG 2.2 AA + 1680/1440/1100/760/390 light+dark where UI is touched.

**Locked choices at plan time:**
- F1 build: **per-test `timeout: 120_000`** on the vite-build case (not globalSetup).
- F3 Popover: public prop is **`label`** (`.d.ts`); replace invalid `dialogLabel`.
- F10 delay: add **`TOOL_EXEC_DELAY_MS`** on analyzer tool routes in [`mocks/analyzer.mjs`](../../mocks/analyzer.mjs) (LLM already has `TOOL_DELAY_MS`).
- Post-answer composer placeholder copy: **“Ask a follow-up…”** (replace current “Queue a follow-up…”).

---

## Gate — persist this plan

- **File:** [`docs/astryx-port/FIX-PLAN-3.md`](FIX-PLAN-3.md)
- **Commit:** `docs: add FIX-PLAN-3 for a11y fidelity and test hardening`

```bash
git add docs/astryx-port/FIX-PLAN-3.md
git commit -sS -m "docs: add FIX-PLAN-3 for a11y fidelity and test hardening"
```

Then stop until Stark says go on F1.

---

## F1 — Test reliability

- **Files:** [`scripts/check-mocks-bundle.test.js`](../../scripts/check-mocks-bundle.test.js), [`src/pages/IncidentsPage.test.jsx`](../../src/pages/IncidentsPage.test.jsx), [`src/test/setup.js`](../../src/test/setup.js); CSS none.
- **Approach:** Set `timeout: 120_000` on the cold `vite build` assertion. In IncidentsPage tests: `afterEach(cleanup)`, unmount, prefer `live: false` (or clear intervals) so ECharts/`onTick` cannot touch `window` after teardown. Extend `setup.js` warn fail regex to also match `open dialog has no accessible name` and keep `usePopover:.*dialogLabel`.
- **Verify:** `npm test` passes **10 runs** with no pre-existing `dist/`.
- **Commit:** `test: harden vitest teardown and cold vite build timeout`

```bash
git add scripts/check-mocks-bundle.test.js src/pages/IncidentsPage.test.jsx src/test/setup.js
git commit -sS -m "test: harden vitest teardown and cold vite build timeout"
```

---

## F2 — First-fetch stale/empty + smoke console

- **Files:** [`src/pages/IncidentsPage.jsx`](../../src/pages/IncidentsPage.jsx) (`AttentionPanel`), optionally [`src/pages/ChartsPage.jsx`](../../src/pages/ChartsPage.jsx) for consistent stale gate, [`src/ui/Panel.jsx`](../../src/ui/Panel.jsx) / [`src/live/StaleBadge.jsx`](../../src/live/StaleBadge.jsx) if needed, [`scripts/smoke.mjs`](../../scripts/smoke.mjs), tests under `src/live/` or page tests; task CSS if any in [`src/styles/app.css`](../../src/styles/app.css).
- **Approach:** When `live.error` (e.g. 503) and **no** `live.data`, show Stale pill (or error+retry copy) instead of forever “Waiting for samples…”. Keep Stale when last-good data exists. Smoke: collect `console` error/warning, fail on them; keep existing stale-pill assertion. Verify `npm run smoke` **3×**.
- **Commit:** `fix(live): show stale on first-fetch failure and fail smoke on console`

```bash
git add src/pages/IncidentsPage.jsx src/pages/ChartsPage.jsx src/ui/Panel.jsx src/live/StaleBadge.jsx src/styles/app.css scripts/smoke.mjs src/live/*.test.* src/pages/*.test.*
git commit -sS -m "fix(live): show stale on first-fetch failure and fail smoke on console"
```

(Exact paths trimmed to files actually changed.)

---

## F3 — Workload picker a11y, keyboard, fit

- **Files:** [`src/shell/WorkloadPicker.jsx`](../../src/shell/WorkloadPicker.jsx), [`src/styles/app.css`](../../src/styles/app.css) (`.jz-wl-*`, identity tags at 1100), [`src/shell/WorkloadPicker.test.jsx`](../../src/shell/WorkloadPicker.test.jsx).
- **Approach:** `Popover` `label="Workload picker"` (not `dialogLabel`). Fix search `TextInput` overflow inside 420px (`box-sizing` / padding / `min-width: 0`). ArrowDown from search → first treeitem; Enter on pod selects, closes, focus returns to trigger. At 1100, wrap or drop least-important GC/JDK field so crumb does not clip.
- **Commit:** `fix(shell): name workload popover and fix keyboard fit`

```bash
git add src/shell/WorkloadPicker.jsx src/shell/WorkloadPicker.test.jsx src/styles/app.css
git commit -sS -m "fix(shell): name workload popover and fix keyboard fit"
```

---

## F4 — Settings DialogHeader

- **Files:** [`src/shell/SettingsDialog.jsx`](../../src/shell/SettingsDialog.jsx), [`src/styles/app.css`](../../src/styles/app.css) if header classes change, [`src/shell/SettingsDialog.test.jsx`](../../src/shell/SettingsDialog.test.jsx).
- **Approach:** Use Astryx `DialogHeader` `title="Settings"` + `onOpenChange` close control; keep padding, intro, SERVICE HEALTH cards (Layout wrappers only if `.d.ts` requires them for header). Test accessible name “Settings”, close returns focus to gear.
- **Commit:** `fix(settings): use DialogHeader for named Settings dialog`

```bash
git add src/shell/SettingsDialog.jsx src/shell/SettingsDialog.test.jsx src/styles/app.css
git commit -sS -m "fix(settings): use DialogHeader for named Settings dialog"
```

---

## F5 — Incident list single selection style

- **Files:** [`src/pages/IncidentsPage.jsx`](../../src/pages/IncidentsPage.jsx), [`src/styles/app.css`](../../src/styles/app.css) (`.jz-inc-list` selection / dark muted), tests + axe color-contrast dark.
- **Approach:** One accent-tinted selection covering the whole row including Open/Closed badge (remove double ListItem grey + lavender inner). Dark selected subtitle ≥4.5:1.
- **Commit:** `fix(incidents): single selected row style and dark contrast`

```bash
git add src/pages/IncidentsPage.jsx src/pages/IncidentsPage.test.jsx src/styles/app.css
git commit -sS -m "fix(incidents): single selected row style and dark contrast"
```

---

## F6 — Incident detail fidelity

- **Files:** [`src/pages/IncidentDetail.jsx`](../../src/pages/IncidentDetail.jsx), [`src/styles/app.css`](../../src/styles/app.css), [`src/pages/IncidentDetail.test.jsx`](../../src/pages/IncidentDetail.test.jsx). Do **not** edit protected `incidents/model.js` (consume existing `card.todo` / confidence).
- **Approach:** “Where in code” heading + mono frame strip (name, share %, link-style flame button); render “What to do” when present; starters two-column with icon before text; confidence as `Badge`; equal vertical gap timeline ↔ incident cards.
- **Commit:** `fix(incidents): detail sections match v4.3 layout`

```bash
git add src/pages/IncidentDetail.jsx src/pages/IncidentDetail.test.jsx src/styles/app.css
git commit -sS -m "fix(incidents): detail sections match v4.3 layout"
```

---

## F7 — Attention mini-chart axes

- **Files:** [`src/pages/IncidentsPage.jsx`](../../src/pages/IncidentsPage.jsx) (`AttentionPanel` option), tests for UTC label + unit formatter helpers (extract small pure fns in page or adjacent testable module **outside** protected `registry.js`/`shared.js` if needed); CSS only if grid padding lives in CSS.
- **Approach:** x-axis labels via UTC `clock`-style formatter; y-axis via `fmtUnit` for the group’s unit (MiB/s, ms, …); `containLabel` / grid padding so labels are not clipped at 1440 and 390.
- **Commit:** `fix(charts): UTC and unit-aware attention mini axes`

```bash
git add src/pages/IncidentsPage.jsx src/pages/IncidentsPage.test.jsx
git commit -sS -m "fix(charts): UTC and unit-aware attention mini axes"
```

---

## F8 — Timeline labels at 390

- **Files:** Prefer [`src/pages/IncidentsPage.jsx`](../../src/pages/IncidentsPage.jsx) `laneOpt` merge and/or [`src/ui/EChart.jsx`](../../src/ui/EChart.jsx) `adaptForWidth`; [`src/charts/lanes.js`](../../src/charts/lanes.js) only if unavoidable (minimal). Tests at 390 width.
- **Approach:** Reduce tick density by width (`interval` / `hideOverlap`); keep lanes contract intact.
- **Commit:** `fix(charts): thin timeline lane labels at 390`

```bash
git add src/pages/IncidentsPage.jsx src/ui/EChart.jsx src/ui/EChart.test.js src/charts/lanes.js
git commit -sS -m "fix(charts): thin timeline lane labels at 390"
```

---

## F9 — Charts page human titles and chrome

- **Files:** [`src/pages/ChartsPage.jsx`](../../src/pages/ChartsPage.jsx), [`mocks/analyzer.mjs`](../../mocks/analyzer.mjs) chart `title` strings if still raw ids, [`src/styles/app.css`](../../src/styles/app.css), new/updated ChartsPage tests. Avoid editing protected `registry.js` (map display titles in the page / mock).
- **Approach:** Human view titles (e.g. v4.3 “CPU used vs the limit”), latest-value subtitle, compact top-right selector, Ask KUSMA primary pill, Show data as button, keep `page: true` dataZoom.
- **Commit:** `fix(charts): human titles and compact charts chrome`

```bash
git add src/pages/ChartsPage.jsx src/pages/ChartsPage.test.jsx mocks/analyzer.mjs src/styles/app.css
git commit -sS -m "fix(charts): human titles and compact charts chrome"
```

---

## F10 — KUSMA mid-run UX and opaque sheet

- **Files:** [`mocks/analyzer.mjs`](../../mocks/analyzer.mjs) (+ test), [`src/kusma/KusmaPane.jsx`](../../src/kusma/KusmaPane.jsx), [`src/kusma/useKusma.js`](../../src/kusma/useKusma.js) if stream placeholders need it, [`src/styles/app.css`](../../src/styles/app.css) ≤1180 sheet/scrim, [`src/kusma/KusmaPane.test.jsx`](../../src/kusma/KusmaPane.test.jsx). **Do not** edit protected `harness.js` unless delay cannot live in the mock.
- **Approach:** (a) `TOOL_EXEC_DELAY_MS` on analyzer tool routes; after send show “Thinking…”, then running tool row, then “Writing the answer…”. (b) Single status line inside pane padding + one live region. (c) Placeholders: running → “Queued when you send…”; after answer → “Ask a follow-up…”; empty → “Ask KUSMA…”. (d) Incident Ask KUSMA attaches removable context card (title, severity, window) + starters. (e) ≤1180 sheet opaque theme surface (not rgba .92 + blur) + page scrim, light and dark.
- **Commit:** `fix(kusma): mid-run states, placeholders, and opaque sheet`

```bash
git add mocks/analyzer.mjs mocks/analyzer.test.js src/kusma/KusmaPane.jsx src/kusma/useKusma.js src/kusma/KusmaPane.test.jsx src/styles/app.css
git commit -sS -m "fix(kusma): mid-run states, placeholders, and opaque sheet"
```

---

## F11 — Plain stale tooltip copy

- **Files:** [`src/live/StaleBadge.jsx`](../../src/live/StaleBadge.jsx) (and/or callers), [`src/live/StaleBadge.test.jsx`](../../src/live/StaleBadge.test.jsx); map away raw `simulated stale`.
- **Approach:** User-facing copy like “Analyzer isn't responding. Showing the last good data from HH:MM:SS UTC (N s ago).” Never surface mock/server `message` verbatim.
- **Commit:** `fix(live): plain-language stale tooltip copy`

```bash
git add src/live/StaleBadge.jsx src/live/StaleBadge.test.jsx src/pages/IncidentsPage.jsx src/pages/ChartsPage.jsx
git commit -sS -m "fix(live): plain-language stale tooltip copy"
```

---

## F12 — REVIEW.md evidence pass

- **Files:** [`docs/astryx-port/REVIEW.md`](REVIEW.md); regenerate under `do_not_commit/shots/` via [`scripts/shots.mjs`](../../scripts/shots.mjs) / [`scripts/axe.mjs`](../../scripts/axe.mjs) (shots stay gitignored). Extend shots capture list if missing evidence/flame/picker/kusma mid-run.
- **Approach:** Capture dashboard 1680/1440/1100/390 light+dark, incident detail, evidence frames+flame, KUSMA mid-run (`TOOL_DELAY_MS` / `TOOL_EXEC_DELAY_MS`) and answered, settings, charts, stale, picker; axe desktop light/dark + 390; mark a row **ok** only after side-by-side vs v4.3 refs; list remaining diffs concretely.
- **Commit:** `docs: refresh REVIEW after FIX-PLAN-3 QA pass`

```bash
git add docs/astryx-port/REVIEW.md scripts/shots.mjs scripts/axe.mjs
git commit -sS -m "docs: refresh REVIEW after FIX-PLAN-3 QA pass"
```

---

## Order

```mermaid
flowchart LR
  gate[Gate FIX-PLAN-3.md] --> F1
  F1 --> F2 --> F3 --> F4 --> F5 --> F6 --> F7 --> F8 --> F9 --> F10 --> F11 --> F12
```

## app.css ownership (no cross-task bundling)

| Task | Selectors / areas |
|------|-------------------|
| F2 | Stale/empty panel chrome if CSS needed |
| F3 | `.jz-wl-*`, identity tag wrap at 1100 |
| F4 | `.jz-settings*` header alignment with DialogHeader |
| F5 | `.jz-inc-list` selection + dark subtitle |
| F6 | `.jz-detail-*` where/todo/starters/gaps |
| F9 | Charts chrome / selector / Show data |
| F10 | `.jz-kusma` ≤1180 opaque sheet + scrim |
| F7/F8/F11 | Prefer JS; CSS only if unavoidable in that commit |
