# Dev mocks

Committed Node stubs for local UI work. No secrets; demo fleet only (`com.acme`, `fulfillment` / `orders-worker-0`, `cluster: demo`).

## Ports

| Process | Default port | Env |
|---------|--------------|-----|
| Analyzer v2 | **8799** | `PORT` |
| Laya | **8800** | `LAYA_PORT` |
| Jafra Z | **8801** | `JAFRAZ_PORT` |

## Run

```bash
npm run mocks          # analyzer + Laya + Jafra Z
npm run dev:mock       # mocks + Vite with VITE_* set
```

Or manually:

```bash
VITE_ANALYZER_URL=http://127.0.0.1:8799 \
VITE_LAYA_URL=http://127.0.0.1:8800 \
VITE_JAFRAZ_URL=http://127.0.0.1:8801 \
npm run dev
```

## What each server fakes

- **analyzer.mjs** — `/v2/workloads`, report, timeline, incidents, charts, flame, frames, tools, starters, SSE `/stream`.
- **llm.mjs** — Laya `/healthz` + `/route`; Jafra Z `/health` + SSE `/v1/chat/completions`.

## Behaviours to preserve

1. **Stable incident ids** — `incidentId(type, i)` uses `DUMMY_ANCHOR_MS` (or boot time), not wall-clock per request.
2. **Trend** — only on byte charts (`alloc` / `heap`); count charts get `trend: null`.
3. **SSE newlines** — Jafra Z answer is split on line boundaries (`split(/(?<=\n)/)`), not fixed byte chunks.

## Stale demo (off by default)

```bash
STALE_AFTER_S=25 STALE_GROUP=thread npm run mocks
```

After N seconds from process start, chart / query / flame paths whose id or query string includes `STALE_GROUP` return **503**. Defaults: `STALE_AFTER_S=0`, `STALE_GROUP=` (disabled).

## Tests

```bash
npm test -- mocks
```

Do not `import` from `mocks/` under `src/`. Bundle guard: `scripts/check-mocks-bundle.test.js`.
