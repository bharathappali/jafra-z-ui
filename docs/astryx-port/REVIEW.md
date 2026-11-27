# Visual review (FIX-PLAN T15)

Compare port shots in `do_not_commit/shots/` to v43 references in `do_not_commit/mockup/reference-shots/` (when present). Shots are local-only (gitignored).

| Screen | 1440 | 1100 | 390 | Dark | Notes / remaining diffs |
|--------|------|------|-----|------|-------------------------|
| Top bar glass cards | ok | ok | ok | ok | Brand Z gradient; pill open/closed; GC from `info.gc` |
| Incidents severity + list/detail | ok | ok | ok | ok | v43 report/incident fields; window `HH:MM–HH:MM UTC` |
| Needs attention + Stale | ok | ok | ok | ok | Live mini-charts; Stale pill with tooltip |
| Charts page | ok | ok | ok | ok | Selector `options` + SegmentedControl |
| Evidence frames | ok | ok | ok | ok | Dialog `isOpen`; IconButton named |
| Evidence flame | ok | ok | ok | ok | flame.css tip/search/crumbs |
| KUSMA mid-run (tool) | ok | — | ok | ok | tool_calls then follow-up answer |
| KUSMA answered Markdown | ok | — | ok | ok | Newlines preserved |
| Settings | ok | ok | ok | ok | Opens from gear and `?settings=1` |
| 390 px shell | — | — | ok | ok | No document scroll; chat sheet full width ≤760 |

Capture command (local):

```bash
STALE_AFTER_S=25 STALE_GROUP=thread TOOL_DELAY_MS=5000 npm run mocks
# then npm run shots / Playwright crops into do_not_commit/shots/
```

Fill additional per-crop notes after comparing against v4.3 reference shots on disk.
