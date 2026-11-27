# Jafra Z UI

React + Astryx dashboard for the Jafra analyzer (ported from v43 vanilla). The chat assistant is **KUSMA**; it runs on the **Jafra Z** model. Numbers come from the analyzer v2 API.

Port plan and rules: [`docs/astryx-port/PLAN.md`](docs/astryx-port/PLAN.md), [`RULES.md`](docs/astryx-port/RULES.md), [`DONE.md`](docs/astryx-port/DONE.md), [`VERSIONS.md`](docs/astryx-port/VERSIONS.md).

## Run

```bash
npm install
npm run mocks          # committed mocks/ on 8799 / 8800 / 8801
# in another shell:
VITE_ANALYZER_URL=http://127.0.0.1:8799 \
VITE_LAYA_URL=http://127.0.0.1:8800 \
VITE_JAFRAZ_URL=http://127.0.0.1:8801 \
npm run dev
```

Or one shot: `npm run dev:mock` (mocks + Vite). See [`mocks/README.md`](mocks/README.md).

Open http://127.0.0.1:5173/. Settings (gear) configures Analyzer / Laya / Jafra Z. Same-origin dev proxy is available in Settings during `npm run dev`.

Legacy single-process stub: `node do_not_commit/dummy-api/server.mjs` (port **8787**).

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite on 127.0.0.1:5173 |
| `npm run build` / `preview` | Production build |
| `npm test` | Vitest (jsdom) |
| `npm run theme` | `astryx theme build` → `src/theme/generated/` |
| `npm run mocks` | Start committed `mocks/` (8799 / 8800 / 8801) |
| `npm run dev:mock` | Mocks + Vite with `VITE_*` set |
| `npm run shots` | Playwright screenshots → `do_not_commit/shots/` |
| `npm run axe` | axe WCAG 2.2 AA against the running app |
| `npm run check-pins` | Fail on non-exact Astryx/React/ECharts ranges |

## Stack

- React 19.2.0 + Vite 6 + `@astryxdesign/core` / `theme-neutral` / `cli` **0.7.17** (exact)
- Prebuilt Astryx CSS (no StyleX compiler); custom Jafra theme via `defineTheme`
- ECharts 5.5.1 (+ echarts-gl); flame graph in `src/flame/flame.js`
- Protected v43 modules unchanged except flame `fill` (see PLAN)

## KUSMA

`src/kusma/harness.js` (unchanged): Laya `/route` → Jafra Z `/v1/chat/completions` with analyzer tools. UI: `src/kusma/KusmaPane.jsx` on Astryx Chat.
