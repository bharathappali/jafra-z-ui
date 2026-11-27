# Pinned versions for the Astryx port

Astryx is **0.x**. SemVer for 0.x allows breaking changes in minor releases. Pins are **exact** (no `^` or `~`). Upgrades are their own task: read the changelog, rebuild the theme, run tests + axe, and screenshot-diff before bumping.

## Required pins

| Package | Version | Role |
|---------|---------|------|
| `@astryxdesign/core` | `0.7.17` | Components + prebuilt CSS (`reset.css`, `astryx.css`) |
| `@astryxdesign/theme-neutral` | `0.7.17` | Base theme extended by Jafra |
| `@astryxdesign/cli` | `0.7.17` | `astryx theme build` (devDependency) |
| `react` | `19.2.0` | UI runtime |
| `react-dom` | `19.2.0` | DOM renderer |
| `@stylexjs/stylex` | `0.19.2` | Peer of Astryx (no StyleX compiler in this port; prebuilt CSS) |
| `echarts` | `5.5.1` | Charts (already in v43-fix) |
| `echarts-gl` | `2.0.9` | 3D views; lazy-load where possible (Phase 13) |

## Related exact pins (Phase 1)

| Package | Version | Role |
|---------|---------|------|
| `@vitejs/plugin-react` | `4.5.2` | Vite React plugin |
| `vitest` | `3.2.4` | Unit tests |
| `@testing-library/react` | `16.3.0` | Component tests |
| `jsdom` | `26.1.0` | Test environment |
| `@fontsource/varela-round` | `5.2.5` | Body font (self-hosted) |
| `@fontsource/quicksand` | `5.2.6` | Heading font (self-hosted) |
| `playwright` | `1.58.2` | Screenshots / a11y scripts (dev) |
| `axe-core` | exact (pin when added) | WCAG checks (dev) |

## Enforcement

- `.npmrc` contains `save-exact=true`.
- `scripts/check-pins.test.js` fails if `@astryxdesign/*`, `react`, `react-dom`, or `echarts` use a range instead of an exact version.

## Upgrade process

See `UPGRADES.md` (Phase 14): branch, bump pins, `npm run theme`, tests, axe, screenshot diff, then a dedicated commit.
