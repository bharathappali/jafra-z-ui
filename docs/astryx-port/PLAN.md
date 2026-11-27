# Astryx port plan — Jafra UI (from v43-fix)

Branch: `astryx-port` from `v43-fix` (`098aa1b`).
Base tree at plan time: vanilla Vite UI (no React). React paths below are **targets** to create.

**Cursor never commits.** Each task ends with `git add` + `git commit -sS -m "..."` for Stark.
One task = one commit. Tests ship with the component. WCAG 2.2 AA + 390 px block done.
Pin `@astryxdesign/*` at **0.7.17** exact until a dedicated upgrade task.

## Locked decisions (Stark)

- **No sidebar.** Page switch via top layout switcher only (Phase 5).
- **Mocks:** under `do_not_commit/mocks/` (gitignored). Phase 10 commits only wiring (`package.json`, `scripts/*`, docs) — not mock sources. Ports **8799 / 8800 / 8801**. Existing `do_not_commit/dummy-api/` (8787) remains the older single-process stub.
- **Evidence “tabs” (7.22):** Astryx **SegmentedControl** (not TabList). Record in `ASTRYX-GAPS.md` that TabList is nav + `aria-current`, not ARIA tabs.

## Protected modules (unchanged unless a task says otherwise)

Only Task **7.24a** (and keyboard flame tasks) may touch `flame/flame.js`.

- `src/charts/registry.js`
- `src/charts/lanes.js`
- `src/flame/flame.js`
- `src/kusma/harness.js`
- `src/services/config.js`
- `src/api/client.js`
- `src/api/stream.js`
- `src/incidents/model.js`
- `src/chat/questions.js`
- `src/chat/context.js`
- `src/app/core.js`
- `src/views/shared.js`

## Look

Pastels (surfaces/marks only, never text): periwinkle `#9FA1FF`, pink `#F9B2D7`, butter `#FFF0BE`, mint `#D9F9DF`.
Accents: `#6E70E8` / `#D9619F` (marks, focus); text-on-accent fill `#5A5CD6`. Ink `#24255A`. Frosted glass; soft tinted shadows.

## Reference shots

No `jafra-astryx-shots/` in this repo. Use `do_not_commit/mockup/reference-shots/` for v43 fidelity crops until Phase 14.

## Path map (today → port)

| Today (vanilla) | Port target |
|-----------------|-------------|
| `src/main.js` | `src/main.jsx` (delete vanilla at 3.8 / end Phase 8) |
| `src/app/shell.js` + static `#app` in `index.html` | `src/shell/App.jsx` (+ ViewSwitcher, WorkloadPicker, ServiceChips, SettingsDialog) |
| `src/app/core.js` `state` | wrap with `src/app/store.js` |
| `src/views/dashboard.js` | `src/pages/IncidentsPage.jsx`, `IncidentDetail.jsx`, … |
| `src/views/charts.js` | `src/pages/ChartsPage.jsx`, `ChartPops.jsx` |
| `src/views/evidence.js` | `src/pages/EvidenceDialog.jsx` |
| `src/chat/pane.js` | `src/kusma/KusmaPane.jsx` (+ bus, useKusma, context) |
| `src/styles/{shell,dash4,picker,charts,app}.css` | consolidate to `src/styles/app.css` (+ `flame.css`); remove with 3.8 |
| `#app` root | `#root` |
| Google Fonts in `index.html` | `@fontsource/*` in `main.jsx` |
| — | `src/theme/jafraTheme.ts` → `src/theme/generated/*` |
| `do_not_commit/dummy-api/` | keep; new port mocks in `do_not_commit/mocks/` |

## QUESTION markers

- **QUESTION:** Draft header said 214 tasks / footer 210; treat the task IDs below as authoritative.
- **QUESTION:** Sprite lacks `cube` and `check` (used in charts/chat). Add inline icons or sprite symbols in the task that needs them (Phase 4 / 8 / 9).
- **QUESTION:** Draft Task 3.8 listed `store.js`; real delete set is `src/main.js`, `src/app/shell.js`, `src/views/dashboard.js`, `src/views/charts.js`, `src/views/evidence.js`, `src/chat/pane.js`, plus unused vanilla CSS. Run **last in Phase 8**.
- **QUESTION:** Protected `src/views/shared.js` — React `EChart` should call its `setOpt` / `updateOpt` rather than reimplement merge. Confirm at Phase 4.
- **QUESTION (resolved by Stark):** Mocks in `do_not_commit/` → Phase 10 does not `git add` mock sources; only scripts/docs. Confirm still OK vs partially un-ignoring a path.

---

## How to use / rules

1. Cursor never runs `git commit`, `git push`, `git rebase`, `git reset`, or opens PRs; never changes remotes.
2. Each task ends with exact commands for Stark:
   ```
   git add <files>
   git commit -sS -m "<type(scope): message>"
   ```
3. No `Co-authored-by`, no "Generated with", no AI trailers in commits, comments, or files.
4. One task = one commit. If a task grows, split and tell Stark.
5. Component tasks ship with tests in the same commit; tests must pass before hand-over.
6. WCAG 2.2 AA and responsiveness first. Not done if axe fails, keyboard breaks, or 390 px looks broken.
7. Pin versions exactly; `@astryxdesign/*` stay at **0.7.17**.
8. Keep protected modules unchanged unless a task says otherwise.
9. Keep the look (pastels, glass, ink).
10. Astryx gaps → `docs/astryx-port/ASTRYX-GAPS.md` + smallest wrapper; do not fork the library.

**Per-task hand-over:**
```
Task <id> done.
Changed: <files>
Tests: <command> → <result>
A11y: axe <screen> → 0 violations; keyboard: <what you tried>
Screens: <paths, if any>
Commit (Stark runs):
  git add ...
  git commit -sS -m "..."
```

## What the reference port learned

- **Worked:** React 19 + prebuilt Astryx CSS (no StyleX compiler), `defineTheme` + `astryx theme build`, Popover + TreeList, DropdownMenu radio, Dialog fullscreen, Table data mode, List/ListItem, Token, Badge, StatusDot, Tooltip (`focusTrigger: 'always'`), Banner, Selector + search, SegmentedControl, Chat family, Markdown `isStreaming`, ECharts 5.5.1 + registry behind one wrapper, harness unchanged.
- **Fought:** `#6E70E8` fails AA as text → accent fill `#5A5CD6`; error `#C9353B`, success `#23874A`; glass surface makes Dialog see-through → opaque override; TabList is nav not ARIA tabs → **SegmentedControl for evidence**; Table no row click / clips sideways; AppShell/TopNav wrong for v4.3 glass card row → plain markup + CSS; native dialog Tab escape → wrap; Spinner `label` is visible text; ChatLayout needs own scroll; global focus doubled rings; narrow time axes; bundle ~518 kB gzip app + 342 kB ECharts.
- **Mock traps:** incident ids from "now"; SSE mock dropped newlines; byte trend slopes on count charts.

---

## Phase 0 · Plan first, guardrails

### Task 0.1 · Write the plan file for review
- **Do:** This file. Real paths, locked decisions, **QUESTION:** markers. No source changes beyond this doc.
- **Files:** `docs/astryx-port/PLAN.md`
- **Commit (Stark runs):**
  ```
  git add docs/astryx-port/PLAN.md
  git commit -sS -m "docs: add the Astryx port plan for review"
  ```

### Task 0.2 · Record the guardrails
- **Do:** Write `docs/astryx-port/RULES.md`: no agent git commit/push/PRs; every task ends with `git add` + `git commit -sS` for Stark; no Co-authored-by / Generated with / AI trailers; one task = one commit; WCAG 2.2 AA + responsiveness block done.
- **Files:** `docs/astryx-port/RULES.md`
- **Commit (Stark runs):**
  ```
  git add docs/astryx-port/RULES.md
  git commit -sS -m "docs: record the rules for the Astryx port"
  ```

### Task 0.3 · Record the version pins and why
- **Do:** Write `docs/astryx-port/VERSIONS.md`: `@astryxdesign/core`, `theme-neutral`, `cli` at 0.7.17 exact; react/react-dom 19.2.0; `@stylexjs/stylex` 0.19.2; echarts 5.5.1; echarts-gl 2.0.9. Upgrades are their own task.
- **Files:** `docs/astryx-port/VERSIONS.md`
- **Commit (Stark runs):**
  ```
  git add docs/astryx-port/VERSIONS.md
  git commit -sS -m "docs: record pinned versions for the Astryx port"
  ```

### Task 0.4 · Add a definition of done checklist
- **Do:** Write `docs/astryx-port/DONE.md`: unit tests pass; axe (wcag2a/aa/21aa/22aa) 0 violations; keyboard path tried; 1440×900 + 390×844 + dark screenshots; no console errors; `npm run build` passes.
- **Files:** `docs/astryx-port/DONE.md`
- **Commit (Stark runs):**
  ```
  git add docs/astryx-port/DONE.md
  git commit -sS -m "docs: add the definition of done for port tasks"
  ```

---

## Phase 1 · Toolchain and pins

### Task 1.1 · Pin Astryx packages
- **Do:** Add `@astryxdesign/core` 0.7.17 and `@astryxdesign/theme-neutral` 0.7.17 exact. Add `save-exact=true` to `.npmrc`. Add `scripts/check-pins.test.js`.
- **Files:** `package.json`, `package-lock.json`, `.npmrc`, `scripts/check-pins.test.js`
- **Tests:** `npm ls @astryxdesign/core` → 0.7.17; check-pins fails on non-exact `@astryxdesign/*`.
- **Commit (Stark runs):**
  ```
  git add package.json package-lock.json .npmrc scripts/check-pins.test.js
  git commit -sS -m "build: pin @astryxdesign core and theme-neutral to 0.7.17"
  ```

### Task 1.2 · Pin React 19 and StyleX peer
- **Do:** react 19.2.0, react-dom 19.2.0, `@stylexjs/stylex` 0.19.2 exact.
- **Files:** `package.json`, `package-lock.json`
- **Commit (Stark runs):**
  ```
  git add package.json package-lock.json
  git commit -sS -m "build: add React 19.2.0 and the StyleX peer, pinned"
  ```

### Task 1.3 · Add the Astryx CLI as a dev dependency
- **Do:** `@astryxdesign/cli` 0.7.17 exact; script `theme`: `astryx theme build src/theme/jafraTheme.ts --out src/theme/generated/jafra.css`.
- **Files:** `package.json`, `package-lock.json`
- **Tests:** `npm run theme -- --help` exits 0.
- **Commit (Stark runs):**
  ```
  git add package.json package-lock.json
  git commit -sS -m "build: add the pinned Astryx CLI and a theme script"
  ```

### Task 1.4 · Add @vitejs/plugin-react
- **Do:** `@vitejs/plugin-react` 4.5.2 exact; `plugins: [react(), jzProxy(env)]` in `vite.config.js`. Keep existing `jzProxy` / 5173.
- **Files:** `vite.config.js`, `package.json`, `package-lock.json`
- **Commit (Stark runs):**
  ```
  git add vite.config.js package.json package-lock.json
  git commit -sS -m "build: enable the React plugin in Vite"
  ```

### Task 1.5 · Add vitest + Testing Library + jsdom
- **Do:** vitest 3.2.4, `@testing-library/react` 16.3.0, jsdom 26.1.0 exact; vitest block in `vite.config.js` (`environment: 'jsdom'`, `include: ['src/**/*.test.{js,jsx}']`); `npm test`; smoke `src/smoke.test.js`.
- **Files:** `vite.config.js`, `package.json`, `package-lock.json`, `src/smoke.test.js`
- **Commit (Stark runs):**
  ```
  git add vite.config.js package.json package-lock.json src/smoke.test.js
  git commit -sS -m "test: add vitest with jsdom and Testing Library"
  ```

### Task 1.6 · Self-host the fonts
- **Do:** `@fontsource/varela-round` 5.2.5, `@fontsource/quicksand` 5.2.6; import 400 (Varela) and 500/600/700 (Quicksand) in `src/main.jsx`; remove Google Fonts links from `index.html`.
- **Files:** `package.json`, `package-lock.json`, `src/main.jsx`, `index.html`
- **Commit (Stark runs):**
  ```
  git add package.json package-lock.json src/main.jsx index.html
  git commit -sS -m "build: self-host Varela Round and Quicksand"
  ```

### Task 1.7 · React entry point
- **Do:** `src/main.jsx`: fonts → `@astryxdesign/core/reset.css` → `astryx.css` → generated theme → app css. Render `<App/>` into `#root` in StrictMode.
- **Files:** `src/main.jsx`, `index.html`, `src/main.test.jsx`
- **Commit (Stark runs):**
  ```
  git add src/main.jsx index.html src/main.test.jsx
  git commit -sS -m "feat: add the React entry point with the Astryx CSS order"
  ```

### Task 1.8 · Keep the SVG sprite in index.html
- **Do:** Keep the sprite (flame.js uses `#i-search`); body is `<div id="root">` + module script; add `<meta name="color-scheme" content="light dark">`. Strip static `#app` shell DOM when React shell owns the tree (coordinate with 1.7 / Phase 5 — leave minimal root if shell not ready).
- **Files:** `index.html` (+ test that sprite ids cover `src/ui/icons.jsx` once that exists)
- **Commit (Stark runs):**
  ```
  git add index.html
  git commit -sS -m "chore: keep the icon sprite and add color-scheme meta"
  ```

### Task 1.9 · Split vendor chunks
- **Do:** `manualChunks`: echarts, react. Note sizes in `docs/astryx-port/SIZE.md`.
- **Files:** `vite.config.js`, `docs/astryx-port/SIZE.md`
- **Commit (Stark runs):**
  ```
  git add vite.config.js docs/astryx-port/SIZE.md
  git commit -sS -m "build: split echarts and react into their own chunks"
  ```

### Task 1.10 · Playwright for screenshots (dev only)
- **Do:** playwright 1.58.2 exact; `scripts/shots.mjs` (1440×900, 390×844, dark); output git-ignored.
- **Files:** `package.json`, `package-lock.json`, `scripts/shots.mjs`, `.gitignore`
- **Commit (Stark runs):**
  ```
  git add package.json package-lock.json scripts/shots.mjs .gitignore
  git commit -sS -m "test: add a Playwright screenshot script"
  ```

### Task 1.11 · Add axe-core checks (dev only)
- **Do:** axe-core exact; `scripts/axe.mjs` runs wcag2a, wcag2aa, wcag21aa, wcag22aa; exit 1 on violation.
- **Files:** `package.json`, `package-lock.json`, `scripts/axe.mjs`
- **Commit (Stark runs):**
  ```
  git add package.json package-lock.json scripts/axe.mjs
  git commit -sS -m "test: add an axe WCAG 2.2 AA check script"
  ```

### Task 1.12 · Pin check in CI script
- **Do:** `scripts/check-pins.test.js` fails on non-exact `@astryxdesign/*`, react, react-dom, or echarts ranges.
- **Files:** `scripts/check-pins.test.js`
- **Commit (Stark runs):**
  ```
  git add scripts/check-pins.test.js
  git commit -sS -m "test: fail on unpinned Astryx, React or ECharts versions"
  ```

---

## Phase 2 · Jafra theme as an Astryx custom theme

### Tasks 2.1–2.12 · Theme colour tokens
Per-token commits on `src/theme/jafraTheme.ts`, `src/theme/generated/*`, `src/theme/contrast.test.js`:

| Task | Family | Values (light / dark notes) |
|------|--------|-----------------------------|
| 2.1 | accent | `#5A5CD6` / dark `#9FA1FF` (`#6E70E8` stays for rings/marks) |
| 2.2 | on-accent | `#FFFFFF` / dark `#15163A` |
| 2.3 | text-primary | `#24255A` / dark `#F2F2FF` |
| 2.4 | text-secondary | `#5C5E8F` / dark `#A9AAD6` |
| 2.5 | background-body | `#F3F3FB` / dark `#13142B` |
| 2.6 | background-surface / card | glass rgba(255,255,255,.74/.80); opaque dialog override later |
| 2.7 | success | `#23874A` / `#17703A` / mint `#D9F9DF` |
| 2.8 | warning | `#C98A00` / `#8A5300` / butter `#FFF0BE` |
| 2.9 | error | `#C9353B` / `#B42318` / `#FDE7EA` |
| 2.10 | pastel | periwinkle, pink, butter, mint (surfaces only) |
| 2.11 | border | rgba(36,37,90,.10/.18) |
| 2.12 | shadow | periwinkle-tinted rgba(110,112,232,…) |

Each: `git commit -sS -m "feat(theme): set the <name> tokens"`.

### Task 2.13 · Typography scale
- base 14, ratio 1.16; body `Varela Round`, heading `Quicksand` weight `'700'` (string).
- **Files:** `src/theme/jafraTheme.ts`
- **Commit:** `feat(theme): tighter type scale with Varela Round and Quicksand`

### Task 2.14 · Radius scale
- base 6, multiplier 1.25.
- **Commit:** `feat(theme): consistent radii`

### Task 2.15 · Build the theme and commit generated files
- `npm run theme`; commit `src/theme/generated/*`; `theme-build.test.js` rebuilds and diffs.
- **Commit:** `build(theme): generate the jafra theme`

### Task 2.16 · Contrast test helper
- `src/theme/contrast.js` + tests for every text/background pair; must fail `#6E70E8` on white.
- **Commit:** `test(theme): add WCAG contrast checks for theme pairs`

### Task 2.17 · Opaque dialogs
- Override `.astryx-dialog` to `#FBFBFF` / dark `#1B1C3A` in `src/styles/app.css`.
- **Commit:** `fix(theme): make dialogs opaque over the glass surface`

### Task 2.18 · Backdrop wash
- `.jz-backdrop` radials; `src/shell/App.jsx`; reduced-transparency removes it.
- **Commit:** `feat(theme): add the pastel backdrop wash`

### Task 2.19 · Glass surfaces
- blur(14px) saturate(1.2) on panels/cards/KUSMA/picker/chips; reduced-transparency → opaque.
- **Commit:** `feat(theme): frosted glass surfaces with tinted shadows`

### Task 2.20 · Dark mode wiring
- `<Theme theme={jafraTheme} mode={…}>` + `data-theme` on `<html>`; `?theme=dark`, `localStorage jz-theme`.
- **Files:** `src/shell/App.jsx`, `src/app/store.js`
- **Commit:** `feat(theme): light and dark modes`

### Task 2.21 · Focus ring token
- `--jz-focus: #6E70E8`; app controls only (no double rings on Astryx).
- **Commit:** `feat(a11y): one visible focus ring for app controls`

### Task 2.22 · Pastels as surfaces only
- Audit `app.css`; text on pastels uses darker inks; `src/styles/contrast.test.js`.
- **Commit:** `fix(theme): keep pastels to surfaces with AA text on top`

---

## Phase 3 · State bridge (keep the v43 modules)

### Task 3.1 · store: notify/subscribe/useStore
- `src/app/store.js` + `store.test.js` via `useSyncExternalStore` over `core.js` state.
- **Commit:** `feat(store): wrap core state with a React subscription`

### Task 3.2 · store: onTick for live windows
- **Commit:** `feat(store): tick subscribers once per live window`

### Task 3.3 · store: openJvmStream + refreshLive
- **Commit:** `feat(store): live stream and one-at-a-time refresh`

### Task 3.4 · store: loadWorkloads / selectJvm / loadJvm
- **Commit:** `feat(store): workload and JVM loading`

### Task 3.5 · store: setters
- setLive, setTheme, setPage, setPersona, setChatOpen.
- **Commit:** `feat(store): UI setters`

### Task 3.6 · store: boot
- onStatus → notify; reload on healthy analyzer; pushProxyConfig, checkAll, startPolling(15000); KUSMA closed &lt; 1180 unless `?chat=1`.
- **Commit:** `feat(store): boot sequence and service polling`

### Task 3.7 · URL flags
- `?theme=dark`, `?chat=0|1`, `?page=charts`, `?settings=1`.
- **Files:** `src/app/store.js`, `store.test.js`, `src/shell/App.test.jsx` (or `src/app/App.test.jsx` if colocated)
- **Commit:** `feat: deep-link flags for theme, chat, page and settings`

### Task 3.8 · Retire the vanilla entry
- **Do last in Phase 8.** Delete `src/main.js`, `src/app/shell.js`, `src/views/dashboard.js`, `src/views/charts.js`, `src/views/evidence.js`, `src/chat/pane.js`, and unused vanilla CSS (`shell.css`, `dash4.css`, `picker.css`, `charts.css` as applicable). Keep protected `shared.js` and modules above.
- **Tests:** no imports of removed files; build passes.
- **Commit:** `chore: remove the vanilla UI entry and views`

---

## Phase 4 · Shared primitives

### Task 4.1 · Icons from the sprite
- `src/ui/icons.jsx`: `make(id)` → `<svg><use href="#i-id"/></svg>`, aria-hidden; `NewChatIcon` inline; handle missing `cube`/`check` (**QUESTION**).
- **Commit:** `feat(ui): sprite-backed icon components`

### Tasks 4.2–4.7 · EChart wrapper
- Init/dispose SVG + ResizeObserver; live merge via `setOpt`/`updateOpt` from `views/shared.js` (**QUESTION**); events; `role=img` + aria-label; `adaptForWidth`; optional brush.
- **Files:** `src/ui/EChart.jsx`, tests
- **Commits:** as in original task messages (`feat(ui): ECharts wrapper…`, live merge, events, a11y names, thin labels, brush)

### Task 4.8 · Chart data table alternative
- `src/ui/ChartTable.jsx` — WCAG 1.1.1 / 1.3.1.
- **Commit:** `feat(a11y): table alternative for chart data`

### Tasks 4.9–4.12 · useLiveData
- `src/live/useLiveData.js`: first fetch, tick/interval, keep last good, staleness (12.5 s).
- **Commits:** per original messages

### Tasks 4.13–4.14 · StaleBadge
- Butter pill + Tooltip; reserve header padding in `app.css`.
- **Commits:** per original messages

### Tasks 4.15–4.16 · Panel
- Astryx Card; header/body/footer rhythm in CSS.
- **Files:** `src/ui/Panel.jsx`, `src/styles/app.css`

### Task 4.17 · Skeletons
- Astryx Skeleton; `aria-busy` while loading — `src/pages/*` as pages exist (may land after shell stubs).

### Task 4.18 · Type helpers
- `.jz-muted`, `.jz-small`, `.jz-num`, `.jz-hot`, `.jz-err` + contrast tests.

---

## Phase 5 · App shell, top bar, layout switcher, workload picker

No Astryx AppShell/TopNav for the 60 px glass-card row. Plain landmarks + CSS; Astryx for interactive controls.

### Task 5.1 · App frame
- Theme → `div.jz-app` grid; `header.jz-topbar` (banner), `main#jz-content`, KUSMA `aside`.
- **Files:** `src/shell/App.jsx`, `App.test.jsx`, `src/styles/app.css`
- **Commit:** `feat(shell): app frame with v4.3 top bar row`

### Task 5.2 · Glass card primitive (`.tb-card`)
- **Commit:** `style(shell): frosted glass top bar cards`

### Task 5.3 · Brand card
- **Commit:** `feat(shell): brand card`

### Tasks 5.4–5.6 · Layout switcher
- `src/shell/ViewSwitcher.jsx` — DropdownMenu radio Incidents/Charts; keyboard; focus to page h1.
- Compare crops to `do_not_commit/mockup/reference-shots/` (top ~90 px).

### Task 5.7 · No sidebar (guard)
- **Commit:** `test(shell): guard against a side navigation rail`

### Task 5.8 · Skip link
- **Commit:** `feat(a11y): skip to content link`

### Tasks 5.9–5.13 · WorkloadPicker
- Identity card + Popover + TreeList + keyboard.
- **Files:** `src/shell/WorkloadPicker.jsx`, tests, CSS

### Tasks 5.14–5.16 · Actions card
- Ask KUSMA pill; ServiceChips + theme + settings; status not by colour alone.
- **Files:** `src/shell/App.jsx`, `ServiceChips.jsx`, CSS

### Task 5.17 · Mobile top bar
- ≤700 px: mobile identity card; one picker in a11y tree.
- **Commit:** `fix(responsive): v4.3 mobile top bar and identity card`

### Task 5.18 · Top bar fidelity check
- Crops vs reference; gaps → `docs/astryx-port/ASTRYX-GAPS.md`; `scripts/shots.mjs`.
- **Commit:** `test(shell): top bar fidelity screenshots`

### Task 5.19 · Target size ≥24×24
- **Commit:** `fix(a11y): 24 px minimum targets in the shell`

---

## Phase 6 · Settings and service health

### Tasks 6.1–6.10
- `src/shell/SettingsDialog.jsx`: Dialog frame, service rows, state pills (AA), alerts, URL inputs, focusId, proxy switch, save/reconnect, KUSMA blockers Banner, 390 px layout.
- Commits as in original messages (`feat(settings): …`, `feat(a11y): …`, `style(responsive): settings on phones`).

---

## Phase 7 · Incidents dashboard

### Tasks 7.1–7.20
- `src/pages/IncidentsPage.jsx`, `IncidentDetail.jsx`, `RangePicker.jsx`: header, live control, severity boxes/chips, timeline + EChart, non-drag range, List (not Table for row click), sticky list, selection across windows, detail sections, fetch/cache.

### Tasks 7.21–7.21a · Evidence fullscreen + focus trap
- `src/pages/EvidenceDialog.jsx` — `variant="fullscreen"`; Tab wrap; Esc; return focus.

### Task 7.22 · Evidence: SegmentedControl (locked)
- **Do:** Use Astryx **SegmentedControl** for Frames / Flame (not TabList). Document TabList gap in `docs/astryx-port/ASTRYX-GAPS.md`.
- **Files:** `src/pages/EvidenceDialog.jsx`, `docs/astryx-port/ASTRYX-GAPS.md`
- **Commit:** `fix(a11y): proper tabs in the evidence dialog`  
  (message kept; implementation is SegmentedControl)

### Tasks 7.23–7.26 · Frames, flame, CSS, keyboard
- FlameView; **7.24a** opt-in `fill` in `src/flame/flame.js`; `src/styles/flame.css`; keyboard on canvas.

### Tasks 7.27–7.36
- `src/incidents/rank.js` sticky top 4; subsystem panels + live/stale/errors; other Table (drop columns ≤640); unavailable; Banner; responsive grids.

---

## Phase 8 · Charts page

### Tasks 8.1–8.13
- `src/pages/ChartsPage.jsx`, `ChartPops.jsx`: header, Selector, SegmentedControl views, panel, live/stale, flame views, endpoints table, placeholders, errors, range, trend, popovers, 390 px.
- Then run **Task 3.8** (vanilla deletion).

---

## Phase 9 · KUSMA on Astryx Chat

Harness (`src/kusma/harness.js`) unchanged. Laya routes; Jafra Z answers.

### Tasks 9.1–9.24
- `src/kusma/context.js`, `bus.js`, `useKusma.js`, `KusmaPane.jsx`: context cards, bus, conversation store, harness event map, queue, pane UI (ChatLayout family), composer, persona, blocked Banner, scrollRef, live region, mobile modal sheet ≤1180, scroll-padding, styles.
- Spinner: use `aria-label` (not visible `label`).

---

## Phase 10 · Mock backend (gitignored sources)

### Placement (locked)
- Sources: `do_not_commit/mocks/analyzer.mjs`, `do_not_commit/mocks/llm.mjs` (+ local tests there).
- **Committed:** `package.json` (`npm run mocks`), `scripts/run-mocks.mjs` (or similar) that launches them on 8799/8800/8801 and prints `VITE_*` line; docs.
- Do **not** `git add do_not_commit/**`.

### Tasks 10.1–10.10 (adjusted commits)
- 10.1–10.8: implement under `do_not_commit/mocks/` (local only). Hand-over notes “Stark: no git add for mock sources”. Optional commit of wiring only when scripts exist.
- 10.2 stable incident ids (anchor at boot).
- 10.3–10.5 normals, threads, trend units.
- 10.6 stale simulation.
- 10.7 frames fixture.
- 10.8 Laya + Jafra Z SSE (keep newlines).
- 10.9 `npm run mocks` — **commit** `package.json` (+ launcher script).
- 10.10 keep mocks out of bundle — **commit** `vite.config.js` / build test.

---

## Phase 11 · Accessibility hardening

### Tasks 11.1–11.19
- `scripts/axe.mjs` all screens; `docs/astryx-port/KEYBOARD.md` + `e2e/keyboard-*.spec.js`; headings; landmarks; status text; reflow 320; text spacing; zoom 200%; reduced motion/transparency; forced colours; dark contrast; ChartTable wired; tooltips on focus; `scripts/target-size.mjs`; `docs/astryx-port/SR-NOTES.md`.

---

## Phase 12 · Responsive

Breakpoints: **1180** (KUSMA sheet / incident stack), **860** (attention 1-col), **640** (phone).

### Tasks 12.1–12.6
- Document tokens; `src/ui/useNarrow.js`; screenshot matrix; safe areas; landscape; touch.

---

## Phase 13 · Performance and bundle

### Tasks 13.1–13.6
- visualizer → `SIZE.md`; ban root Astryx imports; lazy Charts/Evidence; lazy echarts-gl; Markdown/KUSMA cost; re-render budget.

---

## Phase 14 · Visual QA and handover

### Tasks 14.1–14.5
- Reference shots; `docs/astryx-port/REVIEW.md`; `e2e/console.spec.js`; README; `docs/astryx-port/UPGRADES.md`.

---

## Phase order note

Do not start Phase 1 until Stark has committed Phase 0 docs and says to proceed — **unless Stark has already approved this plan for full execution.** One task = one commit; hand over commit commands each time; Cursor never runs `git commit`.
