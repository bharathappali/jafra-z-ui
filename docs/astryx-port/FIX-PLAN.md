# Fix broken Astryx port (FIX-PLAN)

**Repo:** `jafra-z-ui` · **Branch:** `astryx-port` · **HEAD:** `eb0d893`

**Gate:** On approval, write this document to [`docs/astryx-port/FIX-PLAN.md`](docs/astryx-port/FIX-PLAN.md) and hand Stark its commit commands, then **stop**. Do not start T1 until Stark says so. When Stark proceeds, run **T0 first**, then T1–T15 in order. Cursor never runs `git commit` / `git push` / rebase / reset / PRs.

**Dev setup (every check):** `npm run mocks` then `VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801 npm run dev`, or `npm run dev:mock`. Stale: `STALE_AFTER_S=25 STALE_GROUP=thread npm run mocks`. URL switches: `?chat=0|1`, `?page=charts`, `?theme=dark`, `?settings=1`.

**Pins:** Keep `@astryxdesign/*` **0.7.17**, `react` **19.2.0**, `echarts` **5.5.1**; change `vite` from `^6.3.5` to exact **6.3.5** (in T14 with smoke/pins, or earlier if a task already touches `package.json`).

**Protected (unchanged):** `charts/registry.js`, `charts/lanes.js`, `kusma/harness.js`, `services/config.js`, `api/*`, `incidents/model.js`, `chat/*`, `views/shared.js`. `flame/flame.js` may only keep its opt-in fill.

**Hand-over per task:** Task id · Changed files · Tests command + result · axe (touched screens, light+dark) · keyboard · screenshots if relevant · then exact `git add` / `git commit -sS -m "…"`.

**Contract source of truth for T1:** shapes v43 consumes (`git show 098aa1b:src/views/dashboard.js`, `…/charts.js`), not the abbreviated field nicknames in the brief. In particular: group KPI field is **`value`** (not a separate `now`); incident **`level`** is the string key v43 indexes (`critical` / `warning` / …) via `SEV`/`LV`; **`status`** is `open`|`closed`; report groups use **`group`**, **`open_incidents`**, dotted **`metric`**, **`unit`**.

---

## T0 — Restore plan-first (no exceptions)

- **Files:** [`docs/astryx-port/PLAN.md`](docs/astryx-port/PLAN.md)
- **Change:** Delete the clause on ~line 536: `— **unless Stark has already approved this plan for full execution.**` Leave the rest of the Phase-order note.
- **Tests:** none (docs)
- **Commit:** `docs: restore plan-first with no execution exception`

```bash
git add docs/astryx-port/PLAN.md
git commit -sS -m "docs: restore plan-first with no execution exception"
```

---

## T1 — Analyzer mock matches v2 / v43 contract

- **Files:** [`mocks/analyzer.mjs`](mocks/analyzer.mjs), [`mocks/analyzer.test.js`](mocks/analyzer.test.js)
- **Report:** `{ window: { from, to }, jdk, groups: [...] }` with all **18** groups (`cpu heap gc metaspace codecache nmt container threads locks vt safepoint jit classes socket file exceptions alloc endpoint`). Each group: `group`, `state`, `metric` (dotted), `value`, `normal`, `unit`, `vs_normal`, optional `reason`/`flags` for unavailable (e.g. NMT). Drop UI-invented `id` / `name` / `incident_count` / `kpi`.
- **Incidents (4):** CPU throttling (open), pool saturation (open), long GC pause (closed), heap near full (closed). Shape: `id`, `type`, `group`, `level`, `status`, `t0`, `t1|null`, `headline`, `how_bad`, `who`, `together` (+ fields `cardModel` already reads). Stable ids via boot/`DUMMY_ANCHOR_MS` anchor.
- **Charts:** real 15m time-series `series[{ metric, unit, points }]`; trend only on byte charts as today.
- **/query:** rows/points for subsystem mini-charts.
- **/info** (get_jvm_info): `gc: { old, young }` names (not string `"G1"`).
- **Stale:** `STALE_AFTER_S` + `STALE_GROUP` → 503 on matching chart/query/flame only after threshold (defaults off).
- **Tests:** contract shape per route; stable ids across delayed calls; stale 503 only for configured group after threshold.
- **Commit:** `test(mocks): analyzer stubs match v43 v2 contract`

---

## T2 — Realistic Jafra Z tool loop

- **Files:** [`mocks/llm.mjs`](mocks/llm.mjs), [`mocks/llm.test.js`](mocks/llm.test.js)
- **Behaviour:** First `/v1/chat/completions` ends with `finish_reason: "tool_calls"` and **stops** (no answer in that response). Answer SSE streams only on the **follow-up** request that carries the tool result. Tool wait = `TOOL_DELAY_MS` (default **200**; **5000** for screenshots).
- **Tests:** two-request flow; newlines preserved in `delta.content`.
- **Commit:** `test(mocks): Jafra Z tool_calls then answer on follow-up`

---

## T3 — Shell grid (skip link + rows)

- **File:** [`src/styles/app.css`](src/styles/app.css)
- **Delete** line ~123: `.jz-app > *:not(.jz-backdrop) { position: relative; z-index: 1; }` (it overrides `.jz-skip` and breaks ≤1180 chat sheet).
- **Skip:** `position: fixed`; hide at `top: -60px`; `:focus` → `top: 12px; left: 12px`.
- **`.jz-app`:** `height: 100dvh` (not min-height), `box-sizing: border-box`, padding/gap 10px, rows `60px minmax(0,1fr)`.
- **Top bar:** grid-row 1, column 1 / -1. **Main:** grid-row 2, column 1, `overflow: auto`, `min-height: 0` (only main scrolls).
- **KUSMA:** grid-row 2, column 2; chat-open columns `minmax(0,1fr) clamp(360px,35vw,60vw)`.
- **≤1180:** chat fixed right sheet `width: min(480px,100vw)`, z above page; **≤760:** `100vw`. **≤1100:** pad/gap 8px.
- **Tests:** Playwright 1440×900: top bar y≈10, h=60; main and chat y≈80. 1100×800: chat `position: fixed`. `document.documentElement.scrollHeight === innerHeight`.
- **Commit:** `fix(shell): correct app grid and fixed skip link`

---

## T4 — Legacy CSS + icon sprite

- **Files:** [`src/styles/app.css`](src/styles/app.css), [`src/styles/flame.css`](src/styles/flame.css), [`src/ui/icons.jsx`](src/ui/icons.jsx)
- **app.css 1–89:** delete unused legacy rules; remap remaining vars to Astryx tokens (`--color-text-primary/secondary`, `--color-border`, `--font-family-code`, `--radius-element`).
- **Base `.icon`:** `width/height 1em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap/join: round; flex: none`.
- **flame.css:** `.fl-bar`, `.fl-crumbs` (accent buttons), `.fl-search` (30px pill + border), `.fl-tip` (floating + shadow, z above dialog), legend swatches, `.fl-flip`, `.fl-match`.
- **Tests:** computed `.icon` in top bar → fill none, stroke = colour; script asserts no `var()` in app.css resolves empty.
- **Commit:** `fix(css): map legacy tokens and fix icon stroke`

---

## T5 — Astryx Dialog + IconButton

- **Source of truth:** `node_modules/@astryxdesign/core/dist` `.d.ts`.
- **Dialog:** `open=` → `isOpen=` in [`EvidenceDialog.jsx`](src/pages/EvidenceDialog.jsx), [`SettingsDialog.jsx`](src/shell/SettingsDialog.jsx) (drop unsupported `title`/`footer` slots if present; compose header/footer as children).
- **IconButton:** `icon={<Svg/>}` + `label=` (optional `tooltip`); remove children/`aria-label` and extra Tooltip wrappers in [`App.jsx`](src/shell/App.jsx), [`IncidentsPage.jsx`](src/pages/IncidentsPage.jsx), [`EvidenceDialog.jsx`](src/pages/EvidenceDialog.jsx), [`KusmaPane.jsx`](src/kusma/KusmaPane.jsx).
- **Tests:** render with mock data; named buttons; dialogs open/close; focus moves in and returns to trigger.
- **Commit:** `fix(a11y): Dialog isOpen and IconButton icon+label`

---

## T6 — Astryx status and labels

- **StatusDot** `status=` → `variant=`: IncidentsPage, IncidentDetail, SettingsDialog, WorkloadPicker, ServiceChips.
- **Badge** `status=`+children → `variant=`+`label=`: IncidentsPage, IncidentDetail, EvidenceDialog.
- **Token** children → `label=` (+ color, onClick): IncidentsPage severity chips.
- **ListItem** → `label`, `description`, `startContent`, `endContent`, `isSelected`, `onClick`: IncidentsPage list.
- **DropdownMenuRadioItem** → `label=`+`description=`+20px icon: [`ViewSwitcher.jsx`](src/shell/ViewSwitcher.jsx).
- **Tests:** visible text for each; axe clean on incidents + switcher.
- **Commit:** `fix(a11y): StatusDot Badge Token ListItem label props`

---

## T7 — Astryx inputs

- **SegmentedControl:** `onChange`/`label`; Item `label=`: ChartsPage, EvidenceDialog, KusmaPane.
- **Switch:** `value`/`onChange(checked)`: SettingsDialog.
- **TextInput:** `onChange(value, event)` — use `value`, not `e.target.value`: SettingsDialog, WorkloadPicker.
- **Selector:** `options` (`{value,label,description}` / section headers if supported) + `onChange` (replace `sections`/`onValueChange`): ChartsPage.
- **Tests:** fail on `console.error` (unknown handler props); charts page renders with mock data.
- **Commit:** `fix(a11y): SegmentedControl Switch TextInput Selector props`

---

## T8 — Charts never crash the app

- **Files:** [`src/ui/EChart.jsx`](src/ui/EChart.jsx), **new** [`src/ui/ErrorBoundary.jsx`](src/ui/ErrorBoundary.jsx), [`src/shell/App.jsx`](src/shell/App.jsx), [`src/ui/Panel.jsx`](src/ui/Panel.jsx)
- **Replace `structuredClone(option)` in `adaptForWidth` with a shallow adapt that **keeps functions**; under 400px `splitNumber: 3` else 4; `axisLabel.hideOverlap: true`.
- **Error boundary** per page and per Panel: inline “This panel failed to render” + Retry.
- **Tests:** adaptForWidth preserves functions; throwing child shows fallback, app not blank.
- **Commit:** `fix(charts): safe option adapt and panel error boundaries`

---

## T9 — Dashboard data contract

- **Files:** [`src/pages/IncidentsPage.jsx`](src/pages/IncidentsPage.jsx), [`src/pages/IncidentDetail.jsx`](src/pages/IncidentDetail.jsx)
- Use `g.group` + `GROUP_LABEL` / `groupName` (not `g.id`/`g.name`).
- Remove inner duplicate `<div id="sub-…">` (Panel already has id).
- Format `report.window` `{from,to}` as `HH:MM–HH:MM UTC · last 15m`.
- Incidents: `status`/`t0`/`t1`/`level` strings; titles via `typeTitle`; open/closed via `isOpen`.
- Other-subsystems table + KPIs: v43 `fmt`/`fmtUnit` (MiB/GiB, pct 1dp, counts int, × 1dp); right-aligned tabular nums.
- Detail: When from t0/t1; How bad from `how_bad`; no empty question placeholders.
- **Tests:** render with T1 fixtures; no `undefined`, `[object Object]`, or raw floats.
- **Commit:** `fix(incidents): consume v43 report and incident fields`

---

## T10 — Live data + Stale badge

- **Files:** IncidentsPage, [`src/ui/Panel.jsx`](src/ui/Panel.jsx), [`src/live/*`](src/live/) (StaleBadge, useLiveData)
- Each Needs-attention panel: KPI + mini series via `useLiveData`; on failed refresh keep last good + Stale pill (header top-right; tooltip with last-updated UTC + age; focusable; `role="status"`).
- **Tests:** `STALE_AFTER_S=25 STALE_GROUP=thread` → Threads shows Stale within 40s and keeps chart.
- **Commit:** `feat(live): subsystem KPI charts and Stale badge`

---

## T11 — KUSMA tool calls + visible errors

- **Files:** [`src/kusma/useKusma.js`](src/kusma/useKusma.js) only (`harness.js` untouched)
- Pass `jvm: jvmRef(selected)` into `runKusma` (harness builds tool URLs from `jvm.ns`/`pod`/`container`).
- Banner errors via `description=` (visible text), not collapsed children.
- **Tests:** T2 mock → `get_jvm_info` running then complete; Markdown answer keeps line breaks.
- **Commit:** `fix(kusma): pass jvm into runKusma and show Banner text`

---

## T12 — Top bar v4.3 spec

- **Files:** [`src/styles/app.css`](src/styles/app.css), [`src/shell/*.jsx`](src/shell/)
- 60px row of separate glass cards, 10px gaps; card glass/dark specs as briefed (radius 18, blur 22, shadows).
- Brand: 30px logo; “Jafra Z” Helvetica 700 21px; Z gradient `#6A6CE0→#C95A9B`; hide text ≤380.
- Layout switcher: 22px view icon `#5A5CD6` (dark `#B4B6FF`) + 12px chevron rotates when open; hover/open pastel gradient fill.
- Identity card (flex 1, whole card = picker trigger): crumb `ns › workload › container` + gradient chevron; title line StatusDot + monospace start+Z + profile + `<GC> · JDK n` from `info.gc` (not hard-coded G1); boxed Pod / JVM·started (≥1600 also ns/container; ≤1300 hide boxes, pod in crumb).
- Actions: Ask KUSMA pill + dividers + 3 service chips + theme/settings; pill states (closed/open/hover/active/focus-visible) per brief; `aria-controls` only while pane exists.
- Picker popover 420px: TextInput + TreeList; Esc returns focus; exactly one picker at any width.
- ≤700: hide chips/dividers/theme (theme in Settings); pill icon-only (name kept); identity moves to full-width glass at top of page.
- **Tests:** Playwright crops 1680/1440/1100/390; timestamp single line; targets ≥24×24.
- **Commit:** `fix(shell): restore v4.3 glass top bar`

---

## T13 — Dark mode AA

- **File:** [`src/styles/app.css`](src/styles/app.css)
- Severity boxes (~227–229): dark tinted glass + AA light text.
- Panels: frosted glass dark `rgba(30,31,62,.55)` + blur (not opaque near-black).
- **Tests:** axe colour-contrast clean on `?theme=dark` for incidents, charts, settings.
- **Commit:** `fix(a11y): dark severity boxes and frosted panels`

---

## T14 — Regression tests + vite pin + smoke

- **Files:** [`src/test/*`](src/test/), **new** [`scripts/smoke.mjs`](scripts/smoke.mjs), [`scripts/check-mocks-bundle.test.js`](scripts/check-mocks-bundle.test.js), [`package.json`](package.json), [`scripts/dev-mock.mjs`](scripts/dev-mock.mjs), pins test if needed
- Page render tests use fixtures from `createAnalyzerHandler` (not empty mocked store); fail on any `console.error`.
- `scripts/smoke.mjs`: start mocks + Vite on free port; light+dark @ 1440/1100/390 — no page errors; top bar y=10; evidence full screen + tabs + Esc focus; Settings from gear and `?settings=1`; KUSMA tool+answer; charts render; Stale with stale env.
- Bundle guard: run `vite build` or **fail** if `dist/` missing (no skip).
- `dev:mock`: `--port` from env (default 5173).
- Pin `vite` to exact `6.3.5`.
- **Commit:** `test: smoke suite fixtures and pin vite 6.3.5`

---

## T15 — Visual QA

- **Files:** [`docs/astryx-port/REVIEW.md`](docs/astryx-port/REVIEW.md); shots under `do_not_commit/shots/` (gitignored)
- Capture dashboard, incident detail, evidence frames/flame, KUSMA mid-run + answered, settings, charts, stale panel, 390px, dark @ 1440/1100/390.
- Fill REVIEW.md: one row per screen vs v4.3 references; note remaining diffs.
- **Commit:** `docs: fill REVIEW after visual QA shots` (REVIEW.md only; shots stay local)

---

## Dependency order (mermaid)

```mermaid
flowchart TD
  gate[Write FIX-PLAN.md and stop]
  T0[T0 PLAN exception gone]
  T1[T1 analyzer contract]
  T2[T2 LLM tool loop]
  T3[T3 shell grid]
  T4[T4 CSS icons]
  T5[T5 Dialog IconButton]
  T6[T6 status labels]
  T7[T7 inputs]
  T8[T8 EChart boundary]
  T9[T9 page contract]
  T10[T10 live stale]
  T11[T11 kusma jvm]
  T12[T12 top bar]
  T13[T13 dark]
  T14[T14 smoke pins]
  T15[T15 REVIEW]
  gate --> T0 --> T1 --> T2 --> T3 --> T4 --> T5 --> T6 --> T7 --> T8 --> T9 --> T10 --> T11 --> T12 --> T13 --> T14 --> T15
```

**Also after FIX-PLAN.md is written (gate commit):**

```bash
git add docs/astryx-port/FIX-PLAN.md
git commit -sS -m "docs: add FIX-PLAN for broken astryx-port runtime"
```
