# FIX-PLAN-2 — remaining astryx-port fixes (R1–R10)

**Repo:** `jafra-z-ui` · **Branch:** `astryx-port` · **HEAD:** `90a60b2`

**Gate:** On approval, write this document to [`docs/astryx-port/FIX-PLAN-2.md`](docs/astryx-port/FIX-PLAN-2.md) and hand Stark its commit commands, then **STOP**. Do not start R1 until Stark says go. Cursor never runs `git commit` / `git push` / rebase / reset / PRs.

**Pins:** `@astryxdesign/*` **0.7.17**, `react`/`react-dom` **19.2.0**, `echarts` **5.5.1**, `vite` **6.3.5** (exact).

**Protected (unchanged):** [`charts/registry.js`](src/charts/registry.js), [`charts/lanes.js`](src/charts/lanes.js), [`kusma/harness.js`](src/kusma/harness.js), [`services/config.js`](src/services/config.js), `api/*`, [`incidents/model.js`](src/incidents/model.js), `chat/*`, [`views/shared.js`](src/views/shared.js). **Exception for R3 only:** [`flame/flame.js`](src/flame/flame.js) may change toolbar HTML/CSS class hooks (Flip/Reset/search layout); keep existing `fill` opt-in. Astryx props only from `node_modules/@astryxdesign/core/dist/*/*.d.ts`.

**Discipline:** One task = one commit; commit contents must match the subject (no CSS for task X hiding in task Y). After each task print exact `git add` / `git commit -sS -m "…"`. WCAG 2.2 AA + 1680/1440/1100/760/390 light+dark where the task touches UI.

**Known facts at plan time:** `package.json` has `vite` `6.3.5` but lock resolves `6.4.5`; [`scripts/smoke.mjs`](scripts/smoke.mjs) line 75 uses `waitUntil: 'networkidle'`; flame mock returns `{total,tree}` while [`toTree`](src/flame/flame.js) expects `{root,…}` and [`EvidenceDialog`](src/pages/EvidenceDialog.jsx) never calls `toTree`; mobile [`WorkloadPicker`](src/shell/App.jsx) is a sibling after `header`, not first child of `main`.

---

## Gate — persist this plan

- **File:** [`docs/astryx-port/FIX-PLAN-2.md`](docs/astryx-port/FIX-PLAN-2.md) (copy of this plan body)
- **Commit:** `docs: add FIX-PLAN-2 for remaining astryx-port fixes`

```bash
git add docs/astryx-port/FIX-PLAN-2.md
git commit -sS -m "docs: add FIX-PLAN-2 for remaining astryx-port fixes"
```

Then stop until Stark says go on R1.

---

## R1 — Lockfile sync

- **Files:** [`package-lock.json`](package-lock.json), new [`scripts/check-lock-pins.test.js`](scripts/check-lock-pins.test.js) (or extend [`scripts/check-pins.test.js`](scripts/check-pins.test.js))
- **Approach:** Regenerate lock so `node_modules/vite` (and `packages["node_modules/vite"].version`) is exactly **6.3.5** matching [`package.json`](package.json). Prefer `npm install vite@6.3.5 --save-exact` / `npm ci`-compatible rewrite without bumping other pins. Test: for every pin in the existing exact list (`@astryxdesign/*`, react, echarts, vite), assert lock version equals `package.json`.
- **Commit:** `build: sync lockfile with vite 6.3.5 pin`

```bash
git add package-lock.json scripts/check-lock-pins.test.js scripts/check-pins.test.js
git commit -sS -m "build: sync lockfile with vite 6.3.5 pin"
```

---

## R2 — Smoke + console guards

- **Files:** [`scripts/smoke.mjs`](scripts/smoke.mjs), [`src/test/setup.js`](src/test/setup.js), [`src/shell/WorkloadPicker.jsx`](src/shell/WorkloadPicker.jsx) (Popover `dialogLabel` only — no TreeList yet)
- **Smoke:** Replace `networkidle` with waits for `.jz-sev` / `.jz-charts` (and settings/KUSMA selectors as needed). Cover FIX-PLAN T14 checklist: no `pageerror` light+dark @1440/1100/390; top bar y≈10 (≈8 at ≤1100); evidence fullscreen + Frames/Flame + Esc returns focus to trigger; settings from gear and `?settings=1`; KUSMA tool row while running then answer (`TOOL_DELAY_MS` short); charts render; Stale with stale env. Exit 0 on success.
- **setup.js:** Fail tests on `console.error` and on the `usePopover` / `dialogLabel` warning string. Give WorkloadPicker Popover a `dialogLabel` (e.g. `"Workload picker"`) per Astryx `.d.ts`.
- **Commit:** `test: working smoke and console guards`

```bash
git add scripts/smoke.mjs src/test/setup.js src/shell/WorkloadPicker.jsx
git commit -sS -m "test: working smoke and console guards"
```

---

## R3 — Flame v2 mock + toolbar

- **Files:** [`mocks/analyzer.mjs`](mocks/analyzer.mjs), [`mocks/analyzer.test.js`](mocks/analyzer.test.js), [`src/pages/EvidenceDialog.jsx`](src/pages/EvidenceDialog.jsx), [`src/styles/flame.css`](src/styles/flame.css), [`src/flame/flame.js`](src/flame/flame.js) (toolbar markup only), flame tests as needed
- **Mock:** Flame route returns analyzer v2 body `{ kind, window, n, flags, root: { name, category, self, total, children } }` with ≥25 nodes across app/jdk/jvm/native and `n` ≈ 10_000 so `flTakeaway` yields e.g. “Mostly your code (38%)…”, not 0%.
- **Dialog:** `import { toTree, … }` and `renderFlame(host, toTree(raw), { fill: true, unit: … })`.
- **Toolbar:** Match v4.3 — legend row, takeaway, search left, hint + Flip + Reset right, bordered canvas card. Fix Flip SVG visibility (stroke/fill classes); remove lone orphan “all” presentation (root via `toTree`).
- **Tests:** mock body shape + `toTree` + takeaway non-zero; toolbar buttons named.
- **Commit:** `fix(flame): v2 flame mock and toolbar`

```bash
git add mocks/analyzer.mjs mocks/analyzer.test.js src/pages/EvidenceDialog.jsx src/styles/flame.css src/flame/flame.js src/flame/flame.test.js
git commit -sS -m "fix(flame): v2 flame mock and toolbar"
```

---

## R4 — Incident detail + list cards

- **Files:** [`src/pages/IncidentsPage.jsx`](src/pages/IncidentsPage.jsx), [`src/pages/IncidentDetail.jsx`](src/pages/IncidentDetail.jsx), [`src/styles/app.css`](src/styles/app.css) (detail/list card rules only), page tests
- **Detail glass card:** radius 18, padding 16–20. Header: StatusDot + title + `group ·` Badge `Open since HH:MM:SS`, confidence top-right. Two-column grid (stack ≤1100): What you felt / When (duration, chunks, peak) / How bad (worst, latest, top thread) / Why together — map `together` ids → title + time rows (**never** raw ids). Where row: frame, %, “Stack frames and flame graph” link. Starter questions with icons. Section labels small-caps 11px secondary.
- **List:** Matching card titled `Incidents · N open · M total`; selected row tint `rgba(159,161,255,.22)`.
- **Tests:** mock fixtures; text must not match `/\-\d{10,}\-/` (raw id pattern).
- **Commit:** `fix(incidents): styled detail card and list`

```bash
git add src/pages/IncidentsPage.jsx src/pages/IncidentDetail.jsx src/styles/app.css src/pages/IncidentsPage.test.jsx src/pages/IncidentDetail.test.jsx
git commit -sS -m "fix(incidents): styled detail card and list"
```

---

## R5 — Dashboard fidelity (severity, timeline, units)

- **Files:** [`src/pages/IncidentsPage.jsx`](src/pages/IncidentsPage.jsx), [`src/pages/ChartsPage.jsx`](src/pages/ChartsPage.jsx), [`src/live/StaleBadge.jsx`](src/live/StaleBadge.jsx), [`src/ui/EChart.jsx`](src/ui/EChart.jsx) and/or page-level lane option merge, [`src/styles/app.css`](src/styles/app.css) (severity/timeline only), [`src/ui/icons.jsx`](src/ui/icons.jsx) if pause/play SVGs added, mocks unit strings if needed
- **Severity:** Uppercase coloured label + total count right-aligned; chips with group colour dot + count; equal-height row.
- **Timeline header:** Title + subtitle “One lane per subsystem…” + Live + `window to HH:MM:SSZ · every 5 s` + pause `IconButton` with real SVG (replace `❚❚`/`▶`).
- **Mini charts:** `containLabel` or compact formatters (fix `grid.left: 36` clipping).
- **Rates without touching `registry.js`:** Normalize mock/`kpiText` units (`count_per_s` → `per_s` / label “/s”) in page or mock so existing `fmtUnit` works.
- **Other-subsystems state:** Badge/StatusDot.
- **Charts header:** `GROUP_LABEL` title, not raw id soup.
- **Lane labels:** Do **not** edit `lanes.js`; merge `axisLabel: { hideOverlap: true, interval: 'auto' }` in IncidentsPage after `laneOption` and/or always-on in `EChart.adaptForWidth` / shallow merge for all widths.
- **Stale tooltip:** `Last updated HH:MM:SS UTC (N s ago). Showing the last good data.` with reason on its own line.
- **Commit:** `fix(incidents): severity, timeline and units match v4.3`

```bash
git add src/pages/IncidentsPage.jsx src/pages/ChartsPage.jsx src/live/StaleBadge.jsx src/ui/EChart.jsx src/styles/app.css src/ui/icons.jsx mocks/analyzer.mjs
git commit -sS -m "fix(incidents): severity, timeline and units match v4.3"
```

*(If R3 already committed mock flame-only, R5 mock unit edits are additive in a separate commit — do not mix flame toolbar into this commit.)*

---

## R6 — Mobile ≤700 shell

- **Files:** [`src/shell/App.jsx`](src/shell/App.jsx), [`src/styles/app.css`](src/styles/app.css) (mobile rules only), shell/axe tests
- **Approach:** Render mobile `WorkloadPicker` as **first child of `main`** (full-width glass, scrolls with page) — not a grid sibling after main. Keep brand text visible until ≤380 (remove ≤700 brand hide). Icon-only Ask KUSMA pill keeps accessible name (`aria-label="Ask KUSMA"` and/or visually hidden text).
- **Tests:** 390 — identity y≈76 above “Incident report”; axe 0 button-name on pill.
- **Commit:** `fix(shell): mobile identity and named KUSMA pill`

```bash
git add src/shell/App.jsx src/styles/app.css src/shell/App.test.jsx
git commit -sS -m "fix(shell): mobile identity and named KUSMA pill"
```

---

## R7 — Workload picker TreeList

- **Files:** [`src/shell/WorkloadPicker.jsx`](src/shell/WorkloadPicker.jsx), [`src/styles/app.css`](src/styles/app.css) (picker popover only), tests
- **Approach:** Astryx `TreeList` from `@astryxdesign/core/TreeList` (exists in 0.7.17). Group ns › workload › pod; match count; selected check; hover/focus. Constrain `TextInput` to popover width (`min-width:0`, box-sizing, no overflow past 420). Esc returns focus (keep).
- **Commit:** `fix(shell): workload picker TreeList`

```bash
git add src/shell/WorkloadPicker.jsx src/styles/app.css src/shell/WorkloadPicker.test.jsx
git commit -sS -m "fix(shell): workload picker TreeList"
```

---

## R8 — Settings spacing + service cards

- **Files:** [`src/shell/SettingsDialog.jsx`](src/shell/SettingsDialog.jsx), [`src/styles/app.css`](src/styles/app.css) (settings only), tests
- **Approach:** Header/body/footer padding 20–24; intro “Service URLs and health… KUSMA needs all three…”; “SERVICE HEALTH” label; each service in bordered card with StatusDot gap 6px; times `HH:MM:SS UTC`; footer right-aligned Cancel + Save. Light + dark.
- **Commit:** `fix(settings): spacing and service cards`

```bash
git add src/shell/SettingsDialog.jsx src/styles/app.css src/shell/SettingsDialog.test.jsx
git commit -sS -m "fix(settings): spacing and service cards"
```

---

## R9 — KUSMA tool progress + surfaces

- **Files:** [`src/kusma/KusmaPane.jsx`](src/kusma/KusmaPane.jsx), [`src/styles/app.css`](src/styles/app.css) (kusma sheet/chat only), kusma tests
- **Approach:** Remove/neutralize empty white `ChatLayout` block (transparent / no min empty chrome). While tool runs: tool row (name, args, spinner) then “Writing the answer…”. Durations with units (`40 ms`). Placeholder `Ask KUSMA…` / follow-up `Queue a follow-up…`. Attached incident context card when opened from incident. ≤1180 sheet ≥.92 opacity or scrim for AA.
- **Tests:** mock with `TOOL_DELAY_MS=1000` shows running tool row before answer.
- **Commit:** `fix(kusma): tool progress and pane surfaces`

```bash
git add src/kusma/KusmaPane.jsx src/styles/app.css src/kusma/KusmaPane.test.jsx
git commit -sS -m "fix(kusma): tool progress and pane surfaces"
```

---

## R10 — Visual QA + REVIEW

- **Files:** [`docs/astryx-port/REVIEW.md`](docs/astryx-port/REVIEW.md); local shots under `do_not_commit/shots/` (gitignored)
- **Approach:** Retake dashboard 1680/1440/1100/390 light+dark, incident detail, evidence frames/flame, KUSMA mid-run/answered, settings, charts, stale, picker vs v4.3 references. Rewrite REVIEW with concrete remaining diffs; mark “ok” only when it matches.
- **Commit:** `docs: refresh REVIEW after second QA pass`

```bash
git add docs/astryx-port/REVIEW.md
git commit -sS -m "docs: refresh REVIEW after second QA pass"
```

---

## Order

```mermaid
flowchart TD
  gate[Write FIX-PLAN-2.md and stop]
  R1[R1 lockfile]
  R2[R2 smoke console]
  R3[R3 flame]
  R4[R4 incident cards]
  R5[R5 dashboard fidelity]
  R6[R6 mobile shell]
  R7[R7 TreeList picker]
  R8[R8 settings]
  R9[R9 KUSMA]
  R10[R10 REVIEW]
  gate --> R1 --> R2 --> R3 --> R4 --> R5 --> R6 --> R7 --> R8 --> R9 --> R10
```

**app.css ownership:** Each of R4–R9 may touch `app.css`, but only the selectors owned by that task in that commit (detail/list; severity/timeline; mobile; picker; settings; kusma). Do not bundle unrelated CSS into another task’s commit.
