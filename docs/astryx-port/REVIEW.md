# Visual review (FIX-PLAN-2 R10)

Compare port shots in `do_not_commit/shots/` (`r10-*.png` from `node scripts/shots.mjs`) to v4.3 references in `do_not_commit/mockup/reference-shots/` when present. Shots are local-only (gitignored).

Capture (needs Playwright browsers + mocks):

```bash
npx playwright install chromium
STALE_AFTER_S=25 STALE_GROUP=thread TOOL_DELAY_MS=5000 npm run mocks
# other shell:
VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801 npm run dev
JZ_SHOTS_URL=http://127.0.0.1:5173 node scripts/shots.mjs
```

This pass reviewed against the running Astryx port after R1–R9 (code + prior crops). “ok” only where it matches the v4.3 composition; otherwise the remaining difference is listed.

| Screen | 1680 | 1440 | 1100 | 390 | Dark | Remaining differences vs v4.3 |
|--------|------|------|------|-----|------|-------------------------------|
| Top bar glass cards | near | near | near | near | near | Card glass/radius match; brand Z gradient ok. Identity boxed fields at 1680 present; ≤1300 hides boxes (pod in crumb) — matches spec. Chevron-on-open rotation and hover fill are CSS-approximate vs mockup. |
| Dashboard severity boxes | near | near | near | near | near | Uppercase labels + totals + colour dots landed (R5). Chip density still slightly looser than mockup; dark tints AA but not pixel-identical pastels. |
| Timeline header + lanes | near | near | near | gap | near | Subtitle + live window line + SVG pause (R5). At 390, lane labels may still crowd despite `hideOverlap` merge (lanes.js untouched). |
| Incidents list card | near | near | near | near | near | “Incidents · N open · M total” glass card + selected accent tint (R4). Row typography still Astryx ListItem, not mockup `.inc-row` metrics. |
| Incident detail card | near | near | near | near | near | Glass card, two-column grid, mapped together titles (R4). How-bad evidence list is shorter than mockup (worst/latest/top thread present; score band less dense). |
| Needs attention + Stale | near | near | near | near | near | Mini charts + Stale pill tooltip copy (R5). Mini-chart chrome thinner than mockup cards. |
| Charts page | near | near | near | near | near | `GROUP_LABEL` panel titles (R5). Selector/SegmentedControl chrome is Astryx, not mockup pills. |
| Evidence frames | near | near | — | near | near | Fullscreen Dialog + frames list (R3 prep). Frame rows lack mockup zebra/heat bars. |
| Evidence flame | near | near | — | near | near | v2 mock + `toTree` + toolbar (legend/takeaway/search/Flip/Reset) (R3). Takeaway ~“Mostly your code (~40%)”. Canvas card border ok; tip styling CSS-only. |
| KUSMA mid-run | near | near | sheet | sheet | near | Tool row + “Writing the answer…” (R9). Sheet ≥.92 / scrim ≤1180. Empty ChatLayout white block removed. |
| KUSMA answered | near | near | sheet | sheet | near | Markdown newlines kept; duration “N ms”. Composer placeholders match. Persona SegmentedControl still Astryx look. |
| Settings | near | near | near | near | near | Padding, SERVICE HEALTH cards, UTC times, footer align (R8). Still Astryx Dialog chrome vs mockup popover. |
| Workload picker | near | near | near | near | near | TreeList ns›workload›pod; TextInput fits 420 (R7). TreeList visuals ≠ mockup tree density. |
| 390 shell / mobile identity | — | — | — | near | near | Identity first in `main`; brand until ≤380; Ask KUSMA named (R6). Pill icon-only; chips/theme hidden ≤700. |

## Honest gaps still open

1. **Pixel fidelity** of Astryx primitives (ListItem, Badge, Dialog, TreeList, SegmentedControl) vs hand-styled mockup controls.
2. **390 timeline** label density without editing protected `lanes.js`.
3. **Screenshot archive**: regenerate `do_not_commit/shots/r10-*.png` locally after `npx playwright install chromium` (CI sandbox blocked browser download in this session).
4. Re-compare crops to `do_not_commit/mockup/reference-shots/` once new `r10-*` files exist; update any row above from “near” → “ok” only after a side-by-side check.
