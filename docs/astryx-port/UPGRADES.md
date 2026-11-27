# Astryx upgrade playbook

1. Branch from `astryx-port` (or main after merge).
2. Read the Astryx changelog for the target version.
3. Bump exact pins in `package.json` for `@astryxdesign/core`, `theme-neutral`, and `cli` together.
4. `npm install` with `save-exact=true`.
5. `npm run theme` and commit regenerated `src/theme/generated/*` if changed.
6. `npm test`, `npm run build`, `npm run axe` (dev server + mocks).
7. Screenshot diff (`npm run shots`) against the previous baseline.
8. One dedicated commit: `build: upgrade Astryx to x.y.z`.
