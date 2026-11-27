# Bundle size baseline

After the first React + Astryx build on `astryx-port` (`npm run build`):

| Chunk | Raw | Gzip |
|-------|-----|------|
| `index` (app) | 1,233 kB | 409 kB |
| `echarts` | 1,033 kB | 342 kB |
| `react` | 194 kB | 60 kB |
| CSS (`index`) | 353 kB | 58 kB |

Reference from the prior port notes: ~518 kB gzip app + ~342 kB gzip ECharts. App is larger here before Phase 13 lazy-load work; ECharts matches.
