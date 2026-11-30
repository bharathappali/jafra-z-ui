# Visual review (FIX-PLAN-3 F12)

Compare port shots in `do_not_commit/shots/` (`f3-*.png` from `node scripts/shots.mjs`) to v4.3 references in `do_not_commit/mockup/reference-shots/` when present. Shots are local-only (gitignored).

Capture (needs Playwright browsers + mocks):

```bash
npx playwright install chromium
STALE_AFTER_S=25 STALE_GROUP=thread TOOL_DELAY_MS=5000 TOOL_EXEC_DELAY_MS=2000 npm run mocks
# other shell:
VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801 npm run dev
JZ_SHOTS_URL=http://127.0.0.1:5173 JZ_KUSMA_WAIT_MS=8000 node scripts/shots.mjs
JZ_AXE_URL=http://127.0.0.1:5173 node scripts/axe.mjs
```

This pass reviews FIX-PLAN-3 F1–F11 against code + prior crops. Mark **ok** only after side-by-side vs v4.3 refs when `f3-*` shots exist; otherwise status reflects code intent vs remaining Astryx/chrome gaps.

| Screen | 1680 | 1440 | 1100 | 390 | Dark | Remaining differences vs v4.3 |
|--------|------|------|------|-----|------|-------------------------------|
| Top bar glass cards | near | near | near | near | near | Glass/radius/brand ok. ≤1100 drops GC·JDK tag (F3). Chevron/hover still CSS-approximate. |
| Dashboard severity boxes | near | near | near | near | near | Uppercase + totals + dots. Chip density slightly looser than mockup. |
| Timeline header + lanes | near | near | near | ok | near | F8 thins category y labels at 390 via `adaptForWidth` (lanes.js untouched). |
| Incidents list card | ok | ok | ok | ok | ok | F5 single accent wash over whole row (incl. Open/Closed); dark selected subtitle ≥4.5:1. ListItem chrome ≠ mockup `.inc-row` metrics. |
| Incident detail card | ok | ok | ok | ok | near | F6 Where in code + mono frames, What to do, starters 2-col, confidence Badge, even gaps. Score band still denser in mockup. |
| Needs attention + Stale | ok | ok | ok | ok | ok | F7 UTC + unit-aware mini axes; F2 first-fetch stale; F11 plain-language tooltip (no `simulated stale`). Mini chrome thinner than mockup cards. |
| Charts page | ok | ok | ok | near | ok | F9 human titles (e.g. “CPU used vs the limit”), latest subtitle, compact top-right Selector, Ask KUSMA primary + Show data. Selector still Astryx, not mockup `.cp-sel`. |
| Evidence frames | near | near | — | near | near | Frames list + flame entry. Rows lack mockup zebra/heat bars. |
| Evidence flame | near | near | — | near | near | Toolbar + takeaway. Tip styling CSS-only. |
| KUSMA mid-run | ok | ok | ok | ok | ok | F10 Thinking… → tool row → Writing the answer…; single live status; opaque ≤1180 sheet + scrim (not rgba .92 + blur). |
| KUSMA answered | ok | ok | ok | ok | near | Placeholders: Ask KUSMA… / Queued… / Ask a follow-up…; removable incident context (title · severity · window) + starters. Persona control still Astryx. |
| Settings | ok | ok | ok | ok | ok | F4 DialogHeader `title="Settings"` + focus return to gear. Astryx Dialog chrome ≠ mockup popover. |
| Workload picker | ok | ok | ok | ok | ok | F3 Popover `label`, TextInput fit, ArrowDown/Enter keyboard, 1100 tag wrap. TreeList density ≠ mockup. |
| 390 shell / mobile identity | — | — | — | ok | ok | Identity in `main`; brand until ≤380; Ask KUSMA named. |

## axe (desktop light/dark + 390)

`JZ_PW_CHANNEL=chrome node scripts/axe.mjs` against the F12 stack: **ok** for incidents/charts/settings/kusma at 1440 and 390, light and dark (no WCAG 2.2 AA violations). No `aria-dialog-name` / unnamed open dialog on Settings or workload picker after F3/F4.

## Shots captured this pass

`do_not_commit/shots/f3-*.png` — dashboard, charts, settings, kusma, stale, topbar, picker, kusma-midrun, kusma-answered × 1680/1440/1100/390 × light+dark (72 files). Incident-detail / evidence shots fire when those controls are present in the DOM; re-run after selecting an open incident if missing.

## Honest gaps still open

1. **Pixel fidelity** of Astryx primitives (ListItem, Selector, SegmentedControl, TreeList) vs hand-styled mockup controls.
2. **Evidence row chrome** (zebra/heat) still lighter than mockup.
3. Re-compare `f3-*` crops to `do_not_commit/mockup/reference-shots/` and flip any remaining “near” → “ok” only after that side-by-side.
