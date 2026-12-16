import type { IndicatorDefinition, PillarId } from './types';

export const ONESTATS_API_BASE = 'https://onestats.org';

export const ONESTATS_ATTRIBUTION =
  'Live open data via OneStats API (onestats.org) — Sources: World Bank WDI (CC BY 4.0), IMF World Economic Outlook, World Bank CCKP / Copernicus ERA5 & CMIP6 SSP2-4.5, Ember Yearly Electricity Data (CC BY 4.0).';

/**
 * Companion climate projection indicator fetched alongside cckp:tas
 * to attach 2040 projected mean temperature (projection2040) onto cckp:tas.
 */
export const TAS_PROJECTION_INDICATOR_ID = 'cckp:tas.ssp245';

/**
 * 17 live-verified primary indicators across 5 pillars (per docs/api-contract.md).
 */
export const INDICATORS: IndicatorDefinition[] = [
  // Pillar 1: Macroeconomics & Purchasing Power (4)
  {
    id: 'wb:NY.GDP.PCAP.PP.CD',
    title: 'GDP per Capita (PPP)',
    shortTitle: 'GDP / Capita',
    pillar: 'macro',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: 'USD (PPP)',
    format: 'currency',
    decimals: 0,
    direction: 'higher_is_better',
    description:
      'Gross domestic product per capita converted to international dollars using purchasing power parity rates.',
    defaultWeight: 1.2,
  },
  {
    id: 'imf:NGDP_RPCH',
    title: 'Real GDP Growth',
    shortTitle: 'GDP Growth',
    pillar: 'macro',
    source: 'imf',
    sourceName: 'IMF WEO',
    unit: '%',
    format: 'percent',
    decimals: 2,
    direction: 'higher_is_better',
    description: 'Annual percentage change in constant-price gross domestic product.',
    defaultWeight: 1.0,
  },
  {
    id: 'imf:PCPIPCH',
    title: 'Consumer Price Inflation',
    shortTitle: 'Inflation',
    pillar: 'macro',
    source: 'imf',
    sourceName: 'IMF WEO',
    unit: '%',
    format: 'percent',
    decimals: 2,
    direction: 'target_range',
    targetRange: {
      min: 1.5,
      max: 3.0,
      ideal: 2.0,
      falloffMin: -2.0,
      falloffMax: 15.0,
    },
    description:
      'Annual average consumer price inflation rate; moderate inflation (1.5%–3.0%) scores highest.',
    defaultWeight: 1.0,
  },
  {
    id: 'wb:SL.UEM.TOTL.ZS',
    title: 'Unemployment Rate',
    shortTitle: 'Unemployment',
    pillar: 'macro',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '%',
    format: 'percent',
    decimals: 1,
    direction: 'lower_is_better',
    description:
      'Share of the total labor force without work but available for and seeking employment (ILO modeled).',
    defaultWeight: 0.9,
  },

  // Pillar 2: Quality of Life & Demographics (4)
  {
    id: 'wb:SP.DYN.LE00.IN',
    title: 'Life Expectancy at Birth',
    shortTitle: 'Life Expectancy',
    pillar: 'quality_of_life',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: 'years',
    format: 'years',
    decimals: 1,
    direction: 'higher_is_better',
    description:
      'Average number of years a newborn is expected to live if prevailing mortality patterns remain constant.',
    defaultWeight: 1.2,
  },
  {
    id: 'wb:SH.XPD.CHEX.GD.ZS',
    title: 'Health Expenditure (% of GDP)',
    shortTitle: 'Health Spend',
    pillar: 'quality_of_life',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '% of GDP',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description:
      'Current public and private healthcare spending as a percentage of gross domestic product.',
    defaultWeight: 0.9,
  },
  {
    id: 'wb:VC.IHR.PSRC.P5',
    title: 'Intentional Homicide Rate',
    shortTitle: 'Homicide Rate',
    pillar: 'quality_of_life',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: 'per 100k',
    format: 'number',
    decimals: 2,
    direction: 'lower_is_better',
    description:
      'Intentional homicides per 100,000 people; a core proxy for personal safety and rule of law.',
    defaultWeight: 1.1,
  },
  {
    id: 'wb:SE.TER.ENRR',
    title: 'Tertiary School Enrollment',
    shortTitle: 'Higher Ed',
    pillar: 'quality_of_life',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '% gross',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description:
      'Gross enrollment ratio in tertiary education, indicating talent pool depth and university access.',
    defaultWeight: 0.8,
  },

  // Pillar 3: Digital & Modern Infrastructure (3)
  {
    id: 'wb:IT.NET.USER.ZS',
    title: 'Internet Users',
    shortTitle: 'Internet Access',
    pillar: 'digital',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '%',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description: 'Percentage of individuals using the Internet.',
    defaultWeight: 1.0,
  },
  {
    id: 'wb:IT.NET.BBND.P2',
    title: 'Fixed Broadband Subscriptions',
    shortTitle: 'Broadband',
    pillar: 'digital',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: 'per 100',
    format: 'number',
    decimals: 1,
    direction: 'higher_is_better',
    description:
      'Fixed high-speed broadband subscriptions per 100 inhabitants; key for remote work reliability.',
    defaultWeight: 1.2,
  },
  {
    id: 'wb:EG.ELC.ACCS.ZS',
    title: 'Access to Electricity',
    shortTitle: 'Electricity',
    pillar: 'digital',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '%',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description: 'Percentage of population with reliable access to electricity.',
    defaultWeight: 0.8,
  },

  // Pillar 4: Economic Openness & Trade (3)
  {
    id: 'wb:NE.TRD.GNFS.ZS',
    title: 'Trade Openness (% of GDP)',
    shortTitle: 'Trade / GDP',
    pillar: 'openness',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '% of GDP',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description:
      'Sum of exports and imports of goods and services measured as a share of GDP.',
    defaultWeight: 1.0,
  },
  {
    id: 'wb:BX.KLT.DINV.WD.GD.ZS',
    title: 'FDI Net Inflows (% of GDP)',
    shortTitle: 'FDI Inflows',
    pillar: 'openness',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '% of GDP',
    format: 'percent',
    decimals: 2,
    direction: 'higher_is_better',
    description:
      'Foreign direct investment net inflows as a percentage of GDP, measuring international investor confidence.',
    defaultWeight: 1.0,
  },
  {
    id: 'wb:TM.TAX.MRCH.WM.AR.ZS',
    title: 'Applied Tariff Rate (Weighted Mean)',
    shortTitle: 'Tariff Rate',
    pillar: 'openness',
    source: 'wb',
    sourceName: 'World Bank WDI',
    unit: '%',
    format: 'percent',
    decimals: 2,
    direction: 'lower_is_better',
    description:
      'Weighted mean applied tariff rate across all traded products; lower values indicate fewer trade barriers.',
    defaultWeight: 1.0,
  },

  // Pillar 5: Climate & 2040 Resilience (3)
  {
    id: 'cckp:tas',
    title: 'Annual Mean Temperature',
    shortTitle: 'Mean Temp',
    pillar: 'climate',
    source: 'cckp',
    sourceName: 'World Bank CCKP (ERA5 / CMIP6)',
    unit: '°C',
    format: 'temperature',
    decimals: 1,
    direction: 'target_range',
    targetRange: {
      min: 16.0,
      max: 22.0,
      ideal: 19.0,
      falloffMin: 0.0,
      falloffMax: 32.0,
    },
    isClimateTemp: true,
    description:
      'Observed annual mean surface air temperature (paired with SSP2-4.5 2040 warming projection).',
    defaultWeight: 1.0,
  },
  {
    id: 'cckp:hd35.ssp245',
    title: 'Projected Hot Days >35°C (2040)',
    shortTitle: 'Hot Days 2040',
    pillar: 'climate',
    source: 'cckp',
    sourceName: 'World Bank CCKP (CMIP6 SSP2-4.5)',
    unit: 'days',
    format: 'days',
    decimals: 1,
    direction: 'lower_is_better',
    isProjection: true,
    description:
      'Projected annual number of days exceeding 35°C in 2040 under the middle-of-the-road SSP2-4.5 scenario.',
    defaultWeight: 1.2,
  },
  {
    id: 'ember:clean.share',
    title: 'Clean Electricity Share',
    shortTitle: 'Clean Power',
    pillar: 'climate',
    source: 'ember',
    sourceName: 'Ember',
    unit: '%',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description:
      'Share of total electricity generation produced from low-carbon (renewable and nuclear) sources.',
    defaultWeight: 0.8,
  },
];

export const HISTORICAL_BATCH_IDS: string[] = INDICATORS.filter(
  (ind) => !ind.isProjection
).map((ind) => ind.id);

export const PROJECTION_BATCH_IDS: string[] = [
  TAS_PROJECTION_INDICATOR_ID,
  ...INDICATORS.filter((ind) => ind.isProjection).map((ind) => ind.id),
];

export const INDICATOR_BY_ID: Record<string, IndicatorDefinition> = Object.fromEntries(
  INDICATORS.map((ind) => [ind.id, ind])
);

export const INDICATORS_BY_PILLAR: Record<PillarId, IndicatorDefinition[]> = {
  macro: INDICATORS.filter((i) => i.pillar === 'macro'),
  quality_of_life: INDICATORS.filter((i) => i.pillar === 'quality_of_life'),
  digital: INDICATORS.filter((i) => i.pillar === 'digital'),
  openness: INDICATORS.filter((i) => i.pillar === 'openness'),
  climate: INDICATORS.filter((i) => i.pillar === 'climate'),
};
