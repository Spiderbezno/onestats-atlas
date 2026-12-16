# OneStats Atlas

Global relocation, investment, and climate-resilience country comparator — plus a daily data challenge — powered by live open statistical datasets from [OneStats](https://onestats.org/docs).

## Features

- **Multi-Source Live Data**: Combines 17 verified global indicators across World Bank (`wb:`), IMF (`imf:`), World Bank Climate Change Knowledge Portal (`cckp:` ERA5 + CMIP6 SSP2-4.5 2040 projections), and Ember (`ember:`).
- **Custom Indicator Search**: Search the full live OneStats catalog (`/v1/search`) and merge any additional indicator into the live scoring engine and map.
- **Deterministic Multi-Scale Scoring Engine**: Winsorized normalization, `higher_is_better` / `lower_is_better` / `target_range` scoring (ideal mean temperature and inflation target), honest missing-data re-weighting with coverage confidence tiers (`High`, `Medium`, `Low`), and 5 curated presets (*Balanced*, *Digital Nomad*, *Family & Stability*, *Investor*, *Climate 2040*).
- **Interactive World Choropleth & Country Dossiers**: Natural Earth SVG choropleth (`d3-geo` + `world-atlas`), slide-over country dossiers with 10-year SVG sparklines and 2040 climate deltas, and a 3-country Head-to-Head Comparison Matrix.
- **Daily Game Mode**: Deterministic date-seeded **Higher / Lower** (5 rounds) and **Curve Mystery** (3 rounds, progressive clues) with local streak persistence and Wordle-style shareable result grids.
- **Bilingual EN / ES & 2x PNG Export Cards**: Instant English / Spanish toggle and editorial `1200x630` PNG share cards for Top 3 rankings and side-by-side comparisons.

## Local Development

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start Vite dev server with the built-in OneStats caching proxy.
- `npm run build` — Type-check (`tsc --noEmit`) and build static production bundle into `dist/`.
- `npm run preview` — Preview the production build locally.
- `npm test` — Run the Vitest test suite.
- `npm run sync-data` — Refresh `public/data/onestats-snapshot.json` live from `https://onestats.org/v1/data`.

## Deploying on Cloudflare

This app is ready for static hosting on **Cloudflare Workers Static Assets** (recommended for new projects) or **Cloudflare Pages**:

- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Automatic data refresh**: `.github/workflows/sync-data.yml` runs every Monday at 06:00 UTC (or manually via *Run workflow*) to refresh `public/data/onestats-snapshot.json`.

Live custom indicator search and fetches fall back directly to `https://onestats.org/v1/*` (`CORS: *`) when deployed statically.

## Data Attribution

All statistical series are sourced from the [OneStats API](https://onestats.org/docs) aggregating World Bank WDI, IMF WEO, World Bank CCKP (Copernicus ERA5 & CMIP6), and Ember.
