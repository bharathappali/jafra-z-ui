# Astryx gaps (0.7.17)

Record library mismatches; use the smallest wrapper — do not fork Astryx.

| Gap | Decision |
|-----|----------|
| `TabList` is nav + `aria-current`, not ARIA tabs | Evidence view uses **SegmentedControl** (Task 7.22) |
| `Dialog` uses `--color-background-surface` | Glass surface made dialogs see-through → opaque `.astryx-dialog` override |
| `AppShell` / `TopNav` thin strip; hide startContent on phones | Custom top bar markup + CSS; Astryx only for interactive controls |
| `Table` no row click; clips instead of sideways scroll | Incident list uses `List`/`ListItem`; dense table drops columns ≤640 |
| Native modal `Tab` can leave to browser chrome | Evidence fullscreen adds Tab wrap |
| `Spinner` `label` is visible text | Use `aria-label` instead |
| `ChatLayout` assumes full page | KUSMA pane owns `scrollRef` / scroll container |
| `#6E70E8` fails AA as text (4.08:1) | Accent **fill** `#5A5CD6`; `#6E70E8` for rings/marks |
| Stock error/success failed under white badge text | Error `#C9353B`, success `#23874A` |
| DropdownMenu focuses first item on open (not checked); arrows wrap | Documented; live with it |
| Top bar fidelity vs v43 reference | Compare to `do_not_commit/mockup/reference-shots/`; note remaining diffs here after Task 5.18 |
