# Definition of done for Astryx port tasks

A task is done only when every applicable item below passes. Document-only tasks skip UI/a11y/screenshot items.

## Checklist

1. **Unit tests** — New or updated tests for the task pass (`npm test` or the task-specific command). Component tasks include tests in the same commit.
2. **axe** — On the touched screen(s), axe with tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa` reports **0** violations.
3. **Keyboard** — The keyboard path for the touched flow is written down in the hand-over and was tried (Tab, Enter/Space, Esc, arrows where relevant). Focus order and return-focus behave correctly for dialogs and menus.
4. **Screenshots** — Looked at **1440×900** and **390×844** (and **dark** when the change affects theme or colour). No obvious layout break, clipped controls, or horizontal scroll (except charts/tables allowed under WCAG 1.4.10).
5. **Console** — No errors or React warnings on the touched screen while exercising the change.
6. **Build** — `npm run build` passes when the task touches runtime/UI code or tooling that affects the bundle.

## Hand-over must include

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

## Not done if

- axe reports any violation on the touched screen,
- keyboard use breaks,
- 390 px looks broken,
- tests fail,
- or the commit message / files contain AI trailers or Co-authored-by.
