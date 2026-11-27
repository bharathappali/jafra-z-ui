# Rules for the Astryx port

These rules are non-negotiable for every task on branch `astryx-port`.

## Git and authorship

- Cursor **never** runs `git commit`, `git push`, `git rebase`, `git reset`, or opens pull requests. Cursor never changes remotes.
- Cursor never stages files solely to create a commit it will then make. Stark owns every commit.
- Each finished task ends with the exact commands for Stark, in this form:

  ```
  git add <the files of this task>
  git commit -sS -m "<type(scope): message>"
  ```

  (`-s` adds Signed-off-by; `-S` GPG-signs.)
- No `Co-authored-by`, no "Generated with", no AI or Cursor trailers or mentions in commit messages, code comments, or files.
- One task = one commit. If a task grows past a single coherent change, split it and tell Stark before handing over.

## Quality gates (block "done")

- Every component task ships with its tests in the **same** commit. Tests must pass before hand-over of the commit commands.
- WCAG 2.2 AA and responsiveness come first. A task is **not done** if:
  - axe reports a violation on the touched screen (rulesets: wcag2a, wcag2aa, wcag21aa, wcag22aa),
  - keyboard use of the touched flow breaks, or
  - the UI looks broken at 390 px width.
- See also `DONE.md` for the full checklist.

## Versions and library policy

- Pin versions exactly. Astryx is 0.x: `@astryxdesign/*` stay at **0.7.17** until a dedicated upgrade task (`VERSIONS.md`, `UPGRADES.md`).
- When Astryx does not fit (missing prop, wrong ARIA pattern), record it in `ASTRYX-GAPS.md` and use the smallest wrapper. Do **not** fork the library.

## Protected modules

Keep these v43 modules unchanged unless a task explicitly says otherwise (only Task 7.24a and related flame keyboard tasks may touch `flame/flame.js`):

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

Keep the Jafra look: pastels periwinkle `#9FA1FF`, pink `#F9B2D7`, butter `#FFF0BE`, mint `#D9F9DF`; accents `#6E70E8` / `#D9619F`; ink `#24255A`; frosted glass; soft tinted shadows. Pastels are surfaces and marks only, never text. Text on accent fills uses the AA accent `#5A5CD6` (see theme tasks).

## Mocks

Mock servers live under committed `mocks/` (ports **8799 / 8800 / 8801**). Run with `npm run mocks` or `npm run dev:mock`. Do not `import` from `mocks/` under `src/`. Do not `git add` paths under `do_not_commit/`.
