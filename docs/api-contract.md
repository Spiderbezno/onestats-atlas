# OneStats API Contract — OneStats Atlas

> Live-verified API specification and indicator catalog for **OneStats Atlas** (`/Users/jorgegomes/Development/onestats-atlas`).
> Verified against live endpoints on `https://onestats.org` (2026-12-16).

---

## 1. Base URL, Auth, CORS, Caching & Limits

| Property | Value |
|---|---|
| **Base URL** | `https://onestats.org` |
| **API Prefix** | `/v1` |
| **Authentication** | None required (read-only public API, no API key) |
| **HTTP Method** | `GET` (all REST endpoints) |
| **CORS** | `access-control-allow-origin: *` (verified with `Origin: http://localhost:5173`; direct browser requests are permitted from any origin) |
| **Compression** | Gzip for responses > 1 kB when `Accept-Encoding: gzip` is sent |
| **Caching Headers** | `cache-control: public, max-age=3600`, `etag: W/"..."` (`If-None-Match` returns `304 Not Modified`) |
| **Observability Headers** | `x-took-us` (server processing time in microseconds; typically `< 1000 µs`), `x-cache` (`hit` or `miss`) |
| **Batch / Size Limits** | Up to **100 indicators** per `/v1/data` request and up to **3,000,000 values** (`series × years`). Requests exceeding this return `400 Bad Request`. |
| **Rate Limits** | No strict API-key rate limit headers observed; served behind Cloudflare + Render with 1-hour public caching. Still recommended to proxy/cache in Express (`server/`) for instant reloads, resilience, and zero redundant upstream hits. |
| **Error Format** | JSON `{"error": "<message>"}` with HTTP `400` (missing/malformed param or size limit) or `404` (unknown indicator, country, or path). |

---

## 2. Country Code Format & Metadata

- **Primary Country Key:** 3-letter **ISO 3166-1 alpha-3** (`code`, e.g., `USA`, `DEU`, `JPN`, `PRT`, `SGP`, `BRA`).
- **Secondary Code:** `/v1/countries` also returns 2-letter **ISO 3166-1 alpha-2** (`iso2`, e.g., `US`, `DE`, `JP`).
- **Country Count:** `218` countries returned by `GET /v1/countries?kind=country`.
- **Aggregates:** Excluded by default (`aggregates=false`) when querying `countries=all`. Aggregates use codes like `WLD` or prefixed publisher codes (`ESTAT:EU27_2020`, `IMF:G110`, `FAO:159`).
- **World Bank Regions** returned by `/v1/countries`:
  - `East Asia & Pacific`
  - `Europe & Central Asia`
  - `Latin America & Caribbean`
  - `Middle East, North Africa, Afghanistan & Pakistan`
  - `North America`
  - `South Asia`
  - `Sub-Saharan Africa`
- **World Bank Income Groups** returned by `/v1/countries`:
  - `High income`, `Upper middle income`, `Lower middle income`, `Low income`

---

## 3. Core Endpoints & Response Schemas

### 3.1 `GET /v1/data` (Primary Time-Series Endpoint)

Fetches multi-indicator, multi-country yearly time series in one request.

**Query Parameters:**
| Parameter | Default | Description |
|---|---|---|
| `indicator` | *(required)* | Comma-separated indicator IDs (e.g., `wb:NY.GDP.PCAP.PP.CD,imf:NGDP_RPCH`) or short names (case-insensitive). Max 100 per call. |
| `countries` | `all` | Comma-separated ISO3 codes, or `all` for every country with data in the requested range. |
| `from` | series start | First calendar year (inclusive, integer). |
| `to` | series end | Last calendar year (inclusive, integer). |
| `aggregates` | `false` | When `countries=all`, set `true` to include regional/global aggregates. |
| `format` | `json` | `json` or `csv`. |
| `lang` | `en` | Optional localization for indicator names/units (50+ languages supported; omit for English). |

**Verified JSON Response Schema:**
```json
{
  "from": 2015,
  "to": 2025,
  "data": [
    {
      "indicator": "wb:NY.GDP.PCAP.PP.CD",
      "name": "GDP per capita, PPP (current international $)",
      "unit": "current international $",
      "source": "wb",
      "series": [
        {
          "country": "DEU",
          "name": "Germany",
          "values": [47683.79, 50564.38, "...", 75406.69]
        }
      ]
    }
  ]
}
```
- `values` has length `(to - from + 1)`; index `i` corresponds to year `from + i`.
- Missing observations are encoded as JSON `null` (never `0`).
- With `format=csv`, returns `indicator,country,year,value` rows with missing values omitted.

---

### 3.2 `GET /v1/countries`

Lists countries and/or aggregates with ISO2, ISO3, region, and income group.

**Query Parameters:** `kind` (`country` [default] | `aggregate` | `all`).

**Verified JSON Response Schema:**
```json
{
  "count": 218,
  "countries": [
    {
      "code": "DEU",
      "iso2": "DE",
      "name": "Germany",
      "kind": "country",
      "region": "Europe & Central Asia",
      "income": "High income"
    }
  ]
}
```

---

### 3.3 `GET /v1/search` and `GET /v1/indicators`

Searches the indicator catalog (or lists all indicators when `q` is omitted).

**Query Parameters:**
| Parameter | Default | Description |
|---|---|---|
| `q` | empty | Space-separated prefix search words matching indicator name or ID. |
| `source` | all | Filter by source prefix: `wb`, `imf`, `eurostat`, `fao`, `comtrade`, `cckp`, `ember`, `openalex`, `unhcr`. |
| `limit` | `20` | Max results (up to `50000`). |

**Verified JSON Response Schema:**
```json
{
  "query": "broadband",
  "matches": 2,
  "results": [
    {
      "id": "wb:IT.NET.BBND.P2",
      "name": "Fixed broadband subscriptions (per 100 people)",
      "unit": "per 100 people",
      "source": "wb",
      "topic": "Infrastructure: Communications",
      "first_year": 1998,
      "last_year": 2025,
      "series": 256
    }
  ]
}
```

---

### 3.4 `GET /v1/indicators/{id}`

Returns full publisher metadata, description, aliases, coverage counts, and observation count for a single indicator.

---

### 3.5 `GET /v1/rank`

Returns countries ranked by one indicator for a single year (`year` defaults to latest well-covered year; `limit` up to 1000; `order` = `desc` | `asc`).

---

### 3.6 `GET /v1/sources` & `GET /health`

- `GET /v1/sources`: Returns loaded datasets, licenses, indicator/value counts, and `built_at_unix`.
- `GET /health`: Returns plain text `ok`.

---

## 4. Recommended Live Fetch Strategy (2 Batch Calls)

Because `/v1/data` supports up to 100 indicators per call, the backend/client can hydrate the **entire global dataset** in just **2 parallel HTTP GET requests** (~45,000 values total, <1.5% of the 3M-value limit):

1. **Historical & Current Batch (`from=2015&to=2025`, 16 indicators):**
   ```
   GET https://onestats.org/v1/data?indicator=wb:NY.GDP.PCAP.PP.CD,imf:NGDP_RPCH,imf:PCPIPCH,wb:SL.UEM.TOTL.ZS,wb:SP.DYN.LE00.IN,wb:SH.XPD.CHEX.GD.ZS,wb:VC.IHR.PSRC.P5,wb:SE.TER.ENRR,wb:IT.NET.USER.ZS,wb:IT.NET.BBND.P2,wb:EG.ELC.ACCS.ZS,wb:NE.TRD.GNFS.ZS,wb:BX.KLT.DINV.WD.GD.ZS,wb:TM.TAX.MRCH.WM.AR.ZS,cckp:tas,ember:clean.share&countries=all&from=2015&to=2025
   ```
2. **Climate 2040 Projection Batch (`from=2015&to=2045`, 2 indicators):**
   ```
   GET https://onestats.org/v1/data?indicator=cckp:tas.ssp245,cckp:hd35.ssp245&countries=all&from=2015&to=2045
   ```
   - `cckp:tas.ssp245` attaches its `2040` value as `projection2040` onto `cckp:tas` (enabling the 2040 warming delta: `tas.ssp245[2040] - tas.ssp245[2025]`).
   - `cckp:hd35.ssp245` is scored directly using its `2040` projected value (and `2025 -> 2040` delta shows extreme-heat trajectory).

*(Optional companion if historical observed hot days are also displayed in charts: add `cckp:hd35` to Batch 1.)*

---

## 5. Verified Live Indicator Catalog (17 Primary Scored + 1 Companion Projection)

All indicators below were **live-probed on 2026-12-16** with `countries=all` and verified to return rich multi-country time series.

### Pillar 1: `macro` — Macroeconomics & Purchasing Power (4 indicators)

| # | Exact ID | Human Title | Source | Unit | Format | Year Range (Probed) | Countries w/ Data | Direction | Target Range | Sample Values (Latest Year) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `wb:NY.GDP.PCAP.PP.CD` | GDP per Capita (PPP) | `wb` | `current international $` | `currency` | 2015–2025 (185 in 2025) | 200 | `higher_is_better` | — | USA: 90,026.52 (2025), DEU: 75,406.69 (2025), JPN: 55,421.88 (2025), PRT: 53,145.73 (2025), SGP: 163,353.99 (2025), BRA: 23,433.29 (2025) |
| 2 | `imf:NGDP_RPCH` | Real GDP Growth | `imf` | `% change` | `percent` | 2015–2025 (193 in 2025) | 196 | `higher_is_better` | — | USA: 2.34% (2025), DEU: 0.23% (2025), JPN: 1.16% (2025), PRT: 1.86% (2025), SGP: 5.03% (2025), BRA: 2.29% (2025) |
| 3 | `imf:PCPIPCH` | Consumer Price Inflation | `imf` | `% change` | `percent` | 2015–2025 (195 in 2025) | 196 | `target_range` | `min: 1.5, max: 3.0, ideal: 2.0, falloffMin: -2.0, falloffMax: 15.0` | USA: 2.73% (2025), DEU: 2.26% (2025), JPN: 3.19% (2025), PRT: 2.19% (2025), SGP: 0.90% (2025), BRA: 5.02% (2025) |
| 4 | `wb:SL.UEM.TOTL.ZS` | Unemployment Rate | `wb` | `% of labor force` | `percent` | 2015–2025 (182 in 2025) | 187 | `lower_is_better` | — | USA: 4.20% (2025), DEU: 3.71% (2025), JPN: 2.45% (2025), PRT: 6.16% (2025), SGP: 2.82% (2025), BRA: 5.97% (2025) |

---

### Pillar 2: `quality_of_life` — Quality of Life & Demographics (4 indicators)

| # | Exact ID | Human Title | Source | Unit | Format | Year Range (Probed) | Countries w/ Data | Direction | Target Range | Sample Values (Latest Year) |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 | `wb:SP.DYN.LE00.IN` | Life Expectancy at Birth | `wb` | `years` | `years` | 2015–2024 (217 in 2024) | 217 | `higher_is_better` | — | USA: 78.89 (2024), DEU: 80.79 (2024), JPN: 84.04 (2024), PRT: 82.38 (2024), SGP: 83.35 (2024), BRA: 76.02 (2024) |
| 6 | `wb:SH.XPD.CHEX.GD.ZS` | Health Expenditure (% of GDP) | `wb` | `% of GDP` | `percent` | 2015–2024 (192 in 2023) | 193 | `higher_is_better` | — | USA: 16.69% (2023), DEU: 12.27% (2024), JPN: 10.74% (2023), PRT: 10.24% (2024), SGP: 4.49% (2023), BRA: 9.73% (2023) |
| 7 | `wb:VC.IHR.PSRC.P5` | Intentional Homicide Rate | `wb` | `per 100,000 people` | `number` | 2015–2023 (105 in 2022, 83 in 2023) | 163 | `lower_is_better` | — | USA: 5.76 (2023), DEU: 0.91 (2023), JPN: 0.23 (2023), PRT: 0.72 (2022), SGP: 0.07 (2023), BRA: 19.28 (2023) |
| 8 | `wb:SE.TER.ENRR` | Tertiary School Enrollment | `wb` | `% gross` | `percent` | 2015–2025 (128 in 2023, 94 in 2024) | 172 | `higher_is_better` | — | USA: 79.36% (2022), DEU: 76.71% (2024), JPN: 64.49% (2023), PRT: 77.68% (2023), SGP: 97.29% (2023), BRA: 69.73% (2024) |

---

### Pillar 3: `digital` — Digital & Modern Infrastructure (3 indicators)

| # | Exact ID | Human Title | Source | Unit | Format | Year Range (Probed) | Countries w/ Data | Direction | Target Range | Sample Values (Latest Year) |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | `wb:IT.NET.USER.ZS` | Internet Users | `wb` | `% of population` | `percent` | 2015–2025 (182 in 2024) | 208 | `higher_is_better` | — | USA: 94.69% (2024), DEU: 93.50% (2024), JPN: 85.54% (2024), PRT: 88.49% (2024), SGP: 94.38% (2024), BRA: 84.46% (2024) |
| 10 | `wb:IT.NET.BBND.P2` | Fixed Broadband Subscriptions | `wb` | `per 100 people` | `number` | 2015–2024 (169 in 2023, 151 in 2024) | 208 | `higher_is_better` | — | USA: 38.86 (2024), DEU: 45.61 (2024), JPN: 38.63 (2023), PRT: 45.24 (2024), SGP: 27.81 (2024), BRA: 24.08 (2024) |
| 11 | `wb:EG.ELC.ACCS.ZS` | Access to Electricity | `wb` | `% of population` | `percent` | 2015–2024 (215 in 2024) | 215 | `higher_is_better` | — | USA: 100% (2024), DEU: 100% (2024), JPN: 100% (2024), PRT: 100% (2024), SGP: 100% (2024), BRA: 99.80% (2024) |

---

### Pillar 4: `openness` — Economic Openness & Trade (3 indicators)

| # | Exact ID | Human Title | Source | Unit | Format | Year Range (Probed) | Countries w/ Data | Direction | Target Range | Sample Values (Latest Year) |
|---|---|---|---|---|---|---|---|---|---|---|
| 12 | `wb:NE.TRD.GNFS.ZS` | Trade Openness (% of GDP) | `wb` | `% of GDP` | `percent` | 2015–2025 (172 in 2024, 138 in 2025) | 188 | `higher_is_better` | — | USA: 25.02% (2024), DEU: 78.51% (2025), JPN: 44.85% (2024), PRT: 86.40% (2025), SGP: 320.31% (2025), BRA: 35.29% (2025) |
| 13 | `wb:BX.KLT.DINV.WD.GD.ZS` | FDI Net Inflows (% of GDP) | `wb` | `% of GDP` | `percent` | 2015–2025 (184 in 2025) | 200 | `higher_is_better` | — | USA: 1.00% (2025), DEU: 1.88% (2025), JPN: 1.03% (2025), PRT: 3.45% (2025), SGP: 26.34% (2025), BRA: 3.41% (2025) |
| 14 | `wb:TM.TAX.MRCH.WM.AR.ZS` | Applied Tariff Rate (Weighted Mean) | `wb` | `%` | `percent` | 2015–2022 (143 in 2022) | 185 | `lower_is_better` | — | USA: 1.49% (2022), DEU: 1.33% (2022), JPN: 1.64% (2022), PRT: 1.33% (2022), SGP: 0.00% (2022), BRA: 7.26% (2022) |

---

### Pillar 5: `climate` — Climate & 2040 Resilience (3 primary scored + 1 companion projection)

| # | Exact ID | Human Title | Source | Unit | Format | Year Range (Probed) | Countries w/ Data | Direction | Target Range | Sample Values (Latest / 2040) |
|---|---|---|---|---|---|---|---|---|---|---|
| 15 | `cckp:tas` | Annual Mean Temperature | `cckp` | `°C` | `temperature` | 2015–2025 (216 in 2025) | 216 | `target_range` (`isClimateTemp: true`) | `min: 16.0, max: 22.0, ideal: 19.0, falloffMin: 0.0, falloffMax: 32.0` *(user-configurable via idealTemp)* | USA: 10.53°C (2025), DEU: 10.12°C (2025), JPN: 12.94°C (2025), PRT: 16.15°C (2025), SGP: 27.40°C (2025), BRA: 25.16°C (2025) |
| 15b *(companion)* | `cckp:tas.ssp245` | Projected Mean Temperature (SSP2-4.5) | `cckp` | `°C` | `temperature` | 2015–2045 (216 in 2040) | 216 | *(companion for `cckp:tas` `projection2040` & warming delta)* | — | 2025→2040: USA 11.16→11.80°C, DEU 10.10→10.44°C, JPN 12.93→13.52°C, PRT 16.17→16.33°C, SGP 27.46→27.81°C, BRA 26.19→26.61°C |
| 16 | `cckp:hd35.ssp245` | Projected Hot Days >35°C (2040, SSP2-4.5) | `cckp` | `days` | `days` | 2015–2045 (216 in 2040) | 216 | `lower_is_better` (`isProjection: true`) | — | 2025→2040: USA 18.22→21.67d, DEU 0.00→0.04d, JPN 0.03→0.10d, PRT 6.37→7.85d, SGP 0.00→0.00d, BRA 27.21→38.54d |
| 17 | `ember:clean.share` | Clean Electricity Share | `ember` | `%` | `percent` | 2015–2025 (192 in 2024, 95 in 2025) | 201 | `higher_is_better` | — | USA: 43.00% (2025), DEU: 58.46% (2025), JPN: 33.05% (2025), PRT: 80.88% (2025), SGP: 5.52% (2025), BRA: 88.93% (2025) |

---

### Additional Live-Verified Reserve Indicators (Optional)

Verified in the same probe if needed later:
- `imf:GGXWDG_NGDP` — General Government Gross Debt (% of GDP), `imf`, 2015–2025, 192 countries (`lower_is_better`).
- `wb:SP.DYN.IMRT.IN` — Infant Mortality Rate (per 1,000 live births), `wb`, 2015–2024, 196 countries (`lower_is_better`).
- `wb:FX.OWN.TOTL.ZS` — Financial Account Ownership (% ages 15+), `wb`, 2017–2024, 152 countries (`higher_is_better`).
- `cckp:hd35` — Observed Hot Days >35°C (ERA5), `cckp`, 2015–2025, 216 countries (`lower_is_better`).

---

## 6. Data Handling Notes for Backend & Engine

1. **Latest Non-Null Extraction:** Because reporting lags vary by country (e.g., `wb:VC.IHR.PSRC.P5` has 2023 for DEU/USA and 2022 for PRT; `ember:clean.share` has 2025 for 95 countries and 2024 for 192), always scan each country's `values` array backwards from `to` to `from` to pick the **latest non-null observation** (`latestValue`, `latestYear`) — EXCEPT for `isProjection: true` (`cckp:hd35.ssp245`), where `latestValue` should specifically be the **`2040`** projected value (`latestYear: 2040`) and `projection2040` also populated.
2. **2040 Climate Delta for `cckp:tas`:** Populate `cckp:tas`'s `projection2040` from `cckp:tas.ssp245` at year `2040` (and compute warming delta against `cckp:tas.ssp245` at `2025` or `cckp:tas` latest observed so baseline and projection are comparable).
3. **Outlier Winsorization:** Several verified indicators have real extreme outliers (e.g., `wb:NE.TRD.GNFS.ZS` = `320.31%` in Singapore; `wb:BX.KLT.DINV.WD.GD.ZS` can be negative or >100% in financial hubs; `imf:PCPIPCH` can exceed 100% in hyperinflationary economies). The scoring engine MUST winsorize/clip extreme percentiles before scaling.
4. **Honest Missing Data:** Missing values are `null` in OneStats. Never coerce `null` to `0`.

---

## 7. Attribution & Licensing

Display in the app's data provenance footer:
- **Aggregator:** Data via [OneStats API](https://onestats.org/docs) (live read-only open data).
- **World Bank WDI (`wb:`):** CC BY 4.0.
- **IMF World Economic Outlook (`imf:`):** International Monetary Fund (attribution required).
- **World Bank CCKP (`cckp:`):** World Bank open data; observed series contain modified Copernicus Climate Change Service information (ERA5).
- **Ember (`ember:`):** Yearly Electricity Data (CC BY 4.0).
