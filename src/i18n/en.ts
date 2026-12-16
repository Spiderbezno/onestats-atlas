export const en = {
  // Brand & Masthead
  'app.title': 'OneStats Atlas',
  'app.subtitle': 'Global relocation & investment comparator',
  'masthead.source.live': 'Live OneStats API',
  'masthead.source.cache': 'OneStats API (cached)',
  'masthead.source.snapshot': 'OneStats verified snapshot',
  'masthead.source.connecting': 'Connecting to OneStats',
  'masthead.nationsRanked': '{eligible} of {total} nations ranked',
  'masthead.liveIndicators': '{count} live indicators',
  'masthead.refresh': 'Refresh data',
  'masthead.refreshing': 'Refreshing',
  'masthead.refreshTooltip': 'Fetch fresh observations from the OneStats API',
  'masthead.shareIndex': 'Share Index',
  'masthead.linkCopied': 'Link copied',
  'masthead.exportTop3': 'Export Top 3 PNG',
  'masthead.exporting': 'Exporting…',
  'masthead.languageLabel': 'Language',

  // Mode Switcher
  'nav.atlas': 'Atlas',
  'nav.dailyGame': 'Daily Game',

  // Regions
  'region.Global': 'Global',
  'region.Europe': 'Europe',
  'region.Americas': 'Americas',
  'region.Asia-Pacific': 'Asia-Pacific',
  'region.Africa': 'Africa',
  'region.MENA': 'Middle East & North Africa',

  // Confidence Tiers
  'confidence.High': 'High confidence',
  'confidence.Medium': 'Medium confidence',
  'confidence.Low': 'Low confidence',
  'confidence.short.High': 'High',
  'confidence.short.Medium': 'Medium',
  'confidence.short.Low': 'Low',

  // Scoring Directions
  'direction.higher_is_better': 'Higher is better',
  'direction.lower_is_better': 'Lower is better',
  'direction.target_range': 'Target range',

  // Trend Status
  'trend.improving': 'Improving',
  'trend.worsening': 'Worsening',
  'trend.stable': 'Stable',

  // Pillars
  'pillar.macro.title': 'Macroeconomics & Purchasing Power',
  'pillar.macro.shortTitle': 'Macro',
  'pillar.macro.description':
    'Income levels, purchasing power, economic growth momentum, and price stability.',
  'pillar.quality_of_life.title': 'Quality of Life & Demographics',
  'pillar.quality_of_life.shortTitle': 'Quality of Life',
  'pillar.quality_of_life.description':
    'Longevity, healthcare investment, human capital, and demographic vitality.',
  'pillar.digital.title': 'Digital & Modern Infrastructure',
  'pillar.digital.shortTitle': 'Digital',
  'pillar.digital.description':
    'Internet penetration, fixed broadband connectivity, mobile reach, and reliable power.',
  'pillar.openness.title': 'Economic Openness & Trade',
  'pillar.openness.shortTitle': 'Openness',
  'pillar.openness.description':
    'Foreign investment flows, trade integration, tariff openness, and global connectivity.',
  'pillar.climate.title': 'Climate & 2040 Resilience',
  'pillar.climate.shortTitle': 'Climate 2040',
  'pillar.climate.description':
    'Current thermal comfort, extreme heat exposure, and 2040 projected warming trajectory.',

  // Presets
  'preset.balanced.name': 'Balanced Global',
  'preset.balanced.shortName': 'Balanced',
  'preset.balanced.tagline': 'Equal weight across all five national pillars',
  'preset.balanced.description':
    'A neutral baseline assigning equal influence to purchasing power, quality of life, digital readiness, economic openness, and 2040 climate resilience.',
  'preset.digital_nomad.name': 'Digital Nomad',
  'preset.digital_nomad.shortName': 'Digital Nomad',
  'preset.digital_nomad.tagline': 'Connectivity, livability, and mild climate first',
  'preset.digital_nomad.description':
    'Prioritizes high-speed digital infrastructure, everyday quality of life, and comfortable year-round climate for location-independent professionals.',
  'preset.family_stability.name': 'Family & Stability',
  'preset.family_stability.shortName': 'Family & Stability',
  'preset.family_stability.tagline': 'Longevity, macro stability, and safe long-term foundations',
  'preset.family_stability.description':
    'Emphasizes healthcare, life expectancy, economic predictability, and moderate temperate living conditions for long-term relocation.',
  'preset.long_term_investor.name': 'Long-Term Investor',
  'preset.long_term_investor.shortName': 'Investor',
  'preset.long_term_investor.tagline': 'Economic dynamism, trade openness, and capital depth',
  'preset.long_term_investor.description':
    'Focuses on macroeconomic fundamentals, foreign investment openness, trade integration, and modern infrastructure for capital allocation.',
  'preset.climate_2040.name': 'Climate Resilience 2040',
  'preset.climate_2040.shortName': 'Climate 2040',
  'preset.climate_2040.tagline': 'Future-proofed thermal comfort and low heat exposure',
  'preset.climate_2040.description':
    'Heavily weights 2040 climate trajectory, thermal comfort, and institutional capacity to adapt over the coming decades.',
  'preset.custom.name': 'Custom Index',
  'preset.custom.shortName': 'Custom',
  'preset.custom.tagline': 'User-defined pillar weights',
  'preset.custom.description':
    'A tailored weighting profile configured manually in the Weight Studio.',

  // 17 Indicators
  'indicator.wb:NY.GDP.PCAP.PP.CD.title': 'GDP per Capita (PPP)',
  'indicator.wb:NY.GDP.PCAP.PP.CD.shortTitle': 'GDP / Capita',
  'indicator.wb:NY.GDP.PCAP.PP.CD.description':
    'Gross domestic product per capita converted to international dollars using purchasing power parity rates.',

  'indicator.imf:NGDP_RPCH.title': 'Real GDP Growth',
  'indicator.imf:NGDP_RPCH.shortTitle': 'GDP Growth',
  'indicator.imf:NGDP_RPCH.description':
    'Annual percentage change in constant-price gross domestic product.',

  'indicator.imf:PCPIPCH.title': 'Consumer Price Inflation',
  'indicator.imf:PCPIPCH.shortTitle': 'Inflation',
  'indicator.imf:PCPIPCH.description':
    'Annual average consumer price inflation rate; moderate inflation (1.5%–3.0%) scores highest.',

  'indicator.wb:SL.UEM.TOTL.ZS.title': 'Unemployment Rate',
  'indicator.wb:SL.UEM.TOTL.ZS.shortTitle': 'Unemployment',
  'indicator.wb:SL.UEM.TOTL.ZS.description':
    'Share of the total labor force without work but available for and seeking employment (ILO modeled).',

  'indicator.wb:SP.DYN.LE00.IN.title': 'Life Expectancy at Birth',
  'indicator.wb:SP.DYN.LE00.IN.shortTitle': 'Life Expectancy',
  'indicator.wb:SP.DYN.LE00.IN.description':
    'Average number of years a newborn is expected to live if prevailing mortality patterns remain constant.',

  'indicator.wb:SH.XPD.CHEX.GD.ZS.title': 'Health Expenditure (% of GDP)',
  'indicator.wb:SH.XPD.CHEX.GD.ZS.shortTitle': 'Health Spend',
  'indicator.wb:SH.XPD.CHEX.GD.ZS.description':
    'Current public and private healthcare spending as a percentage of gross domestic product.',

  'indicator.wb:VC.IHR.PSRC.P5.title': 'Intentional Homicide Rate',
  'indicator.wb:VC.IHR.PSRC.P5.shortTitle': 'Homicide Rate',
  'indicator.wb:VC.IHR.PSRC.P5.description':
    'Intentional homicides per 100,000 people; a core proxy for personal safety and rule of law.',

  'indicator.wb:SE.TER.ENRR.title': 'Tertiary School Enrollment',
  'indicator.wb:SE.TER.ENRR.shortTitle': 'Higher Ed',
  'indicator.wb:SE.TER.ENRR.description':
    'Gross enrollment ratio in tertiary education, indicating talent pool depth and university access.',

  'indicator.wb:IT.NET.USER.ZS.title': 'Internet Users',
  'indicator.wb:IT.NET.USER.ZS.shortTitle': 'Internet Access',
  'indicator.wb:IT.NET.USER.ZS.description': 'Percentage of individuals using the Internet.',

  'indicator.wb:IT.NET.BBND.P2.title': 'Fixed Broadband Subscriptions',
  'indicator.wb:IT.NET.BBND.P2.shortTitle': 'Broadband',
  'indicator.wb:IT.NET.BBND.P2.description':
    'Fixed high-speed broadband subscriptions per 100 inhabitants; key for remote work reliability.',

  'indicator.wb:EG.ELC.ACCS.ZS.title': 'Access to Electricity',
  'indicator.wb:EG.ELC.ACCS.ZS.shortTitle': 'Electricity',
  'indicator.wb:EG.ELC.ACCS.ZS.description':
    'Percentage of population with reliable access to electricity.',

  'indicator.wb:NE.TRD.GNFS.ZS.title': 'Trade Openness (% of GDP)',
  'indicator.wb:NE.TRD.GNFS.ZS.shortTitle': 'Trade / GDP',
  'indicator.wb:NE.TRD.GNFS.ZS.description':
    'Sum of exports and imports of goods and services measured as a share of GDP.',

  'indicator.wb:BX.KLT.DINV.WD.GD.ZS.title': 'FDI Net Inflows (% of GDP)',
  'indicator.wb:BX.KLT.DINV.WD.GD.ZS.shortTitle': 'FDI Inflows',
  'indicator.wb:BX.KLT.DINV.WD.GD.ZS.description':
    'Foreign direct investment net inflows as a percentage of GDP, measuring international investor confidence.',

  'indicator.wb:TM.TAX.MRCH.WM.AR.ZS.title': 'Applied Tariff Rate (Weighted Mean)',
  'indicator.wb:TM.TAX.MRCH.WM.AR.ZS.shortTitle': 'Tariff Rate',
  'indicator.wb:TM.TAX.MRCH.WM.AR.ZS.description':
    'Weighted mean applied tariff rate across all traded products; lower values indicate fewer trade barriers.',

  'indicator.cckp:tas.title': 'Annual Mean Temperature',
  'indicator.cckp:tas.shortTitle': 'Mean Temp',
  'indicator.cckp:tas.description':
    'Observed annual mean surface air temperature (paired with SSP2-4.5 2040 warming projection).',

  'indicator.cckp:hd35.ssp245.title': 'Projected Hot Days >35°C (2040)',
  'indicator.cckp:hd35.ssp245.shortTitle': 'Hot Days 2040',
  'indicator.cckp:hd35.ssp245.description':
    'Projected annual number of days exceeding 35°C in 2040 under the middle-of-the-road SSP2-4.5 scenario.',

  'indicator.ember:clean.share.title': 'Clean Electricity Share',
  'indicator.ember:clean.share.shortTitle': 'Clean Power',
  'indicator.ember:clean.share.description':
    'Share of total electricity generation produced from low-carbon (renewable and nuclear) sources.',

  // Weight Studio
  'studio.title': 'Weight Studio',
  'studio.subtitle': 'Calibrate your composite index',
  'studio.presets': 'Presets',
  'studio.pillarWeights': 'Pillar Weights',
  'studio.resetWeights': 'Reset',
  'studio.regionFilter': 'Region Filter',
  'studio.idealTemp': 'Ideal Mean Temperature',
  'studio.idealTempHint': 'Countries within ±2°C of your target score 100 on thermal comfort.',
  'studio.minCoverage': 'Minimum Data Coverage',
  'studio.minCoverageHint': 'Exclude nations with fewer than {pct}% of indicators reported.',
  'studio.customIndicators': 'Custom OneStats Indicators',
  'studio.addIndicator': '+ Add OneStats Indicator',
  'studio.removeIndicator': 'Remove custom indicator',
  'studio.customCount': '{count} custom added',
  'studio.indicatorsCount': '{count} indicators',

  // Map
  'map.title': 'Global Composite Index',
  'map.legend.score': 'Composite Score (0–100)',
  'map.legend.noData': 'No data / Below coverage',
  'map.legend.filtered': 'Outside region filter',
  'map.tooltip.rank': 'Rank #{rank}',
  'map.tooltip.unranked': 'Unranked',
  'map.tooltip.coverage': 'Coverage {pct}',
  'map.tooltip.clickInspect': 'Click to inspect dossier',
  'map.resetView': 'Reset view',

  // Leaderboard
  'leaderboard.title': 'Country Rankings',
  'leaderboard.subtitle': '{count} ranked nations',
  'leaderboard.searchPlaceholder': 'Filter countries by name or ISO code…',
  'leaderboard.col.rank': 'Rank',
  'leaderboard.col.country': 'Country',
  'leaderboard.col.score': 'Score',
  'leaderboard.col.pillars': 'Pillar Profile',
  'leaderboard.col.coverage': 'Coverage',
  'leaderboard.col.strength': 'Top Strength',
  'leaderboard.col.compare': 'Compare',
  'leaderboard.pin': 'Pin to compare',
  'leaderboard.pinned': 'Pinned',
  'leaderboard.unpin': 'Remove from comparison',
  'leaderboard.compareButton': 'Compare ({count})',
  'leaderboard.maxPinned': 'Up to 3 countries can be compared at once',
  'leaderboard.empty': 'No countries match the current filter and coverage threshold.',
  'leaderboard.showAll': 'Show all ({count})',
  'leaderboard.showTop': 'Show top {count}',
  'leaderboard.medianScore': 'Median score: {score}',
  'leaderboard.avgCoverage': 'Avg. coverage: {pct}',

  // Country Dossier
  'dossier.close': 'Close dossier',
  'dossier.compositeScore': 'Composite Score',
  'dossier.regionalRank': 'Regional Rank',
  'dossier.globalRank': 'Global Rank',
  'dossier.coverage': 'Data Coverage',
  'dossier.confidence': 'Confidence',
  'dossier.pillarBreakdown': 'Pillar Breakdown',
  'dossier.indicatorDetails': 'Indicator Observations',
  'dossier.weight': 'Weight {pct}%',
  'dossier.percentile': '{pct}th pct',
  'dossier.projection2040': '2040 proj.',
  'dossier.latestYear': 'Latest: {year}',
  'dossier.noData': 'No observation',
  'dossier.pinToCompare': 'Pin to compare',
  'dossier.pinnedToCompare': 'Pinned for comparison',
  'dossier.topStrength': 'Top strength',
  'dossier.topWeakness': 'Key watchpoint',
  'dossier.indicatorsAvailable': '{available} of {total} indicators',

  // Head-to-Head Comparison
  'compare.title': 'Head-to-Head Comparison',
  'compare.subtitle': 'Side-by-side breakdown of pinned nations',
  'compare.close': 'Close comparison',
  'compare.clearAll': 'Clear all',
  'compare.exportPng': 'Export PNG',
  'compare.overallLeader': 'Overall Leader',
  'compare.pillarComparison': 'Pillar Comparison',
  'compare.indicatorComparison': 'Indicator Comparison',
  'compare.keyAdvantages': 'Key Advantages',
  'compare.leader': 'Leader',
  'compare.spread': 'Spread',
  'compare.leadBy': '+{pts} pts',
  'compare.empty': 'Pin 2 to 3 countries from the map or leaderboard to compare them side by side.',
  'compare.needMore': 'Pin at least one more country to run a head-to-head comparison.',
  'compare.removeCountry': 'Remove {name}',

  // Custom Indicator Search Modal
  'searchModal.title': 'Add OneStats Indicator',
  'searchModal.subtitle': 'Search live global indicators from the OneStats catalog and merge them into your index.',
  'searchModal.placeholder': 'Search indicators (e.g. solar, CO2, literacy, tourism)…',
  'searchModal.searching': 'Searching OneStats catalog…',
  'searchModal.emptyQuery': 'Type a keyword to search live OneStats indicators.',
  'searchModal.noResults': 'No indicators found for "{query}".',
  'searchModal.selectPillar': 'Target Pillar',
  'searchModal.selectDirection': 'Scoring Direction',
  'searchModal.add': 'Add to Atlas',
  'searchModal.adding': 'Fetching series…',
  'searchModal.added': 'Added',
  'searchModal.alreadyInAtlas': 'Already in Atlas',
  'searchModal.close': 'Close modal',
  'searchModal.errorSearch': 'Unable to search OneStats right now. Please try again.',
  'searchModal.errorFetch': 'Could not load series for this indicator.',
  'searchModal.resultsCount': '{count} results',

  // Export Cards
  'export.top3.kicker': 'ONESTATS ATLAS · EDITORIAL INDEX',
  'export.top3.title': 'Top 3 Ranked Nations',
  'export.top3.profile': 'Profile',
  'export.top3.region': 'Region',
  'export.top3.weights': 'Pillar Weights',
  'export.top3.score': 'Composite',
  'export.top3.coverage': '{pct}% coverage',
  'export.top3.nationsRanked': '{count} nations ranked',
  'export.top3.empty': 'No ranked nations match the current filters.',

  'export.compare.kicker': 'ONESTATS ATLAS · HEAD-TO-HEAD',
  'export.compare.title': 'Country Comparison',
  'export.compare.leader': 'Overall Leader',
  'export.compare.pillars': 'Pillar Scores (0–100)',
  'export.compare.advantages': 'Key Advantages',
  'export.compare.composite': 'Composite',
  'export.compare.noAdvantages': 'Balanced profile',

  'export.footer.attribution': 'Data via OneStats API (onestats.org) · World Bank, IMF, CCKP, Ember',
  'export.footer.generated': 'Generated {date}',

  // Daily Game
  'game.title': 'OneStats Daily Challenge',
  'game.subtitle': 'Test your global intuition against verified OneStats observations.',
  'game.mode.higherLower': 'Higher / Lower',
  'game.mode.curveMystery': 'Curve Mystery',
  'game.dailyBadge': 'Daily · {date}',
  'game.practiceBadge': 'Practice Mode',
  'game.switchToDaily': 'Daily Challenge',
  'game.switchToPractice': 'Practice Mode',
  'game.streak': 'Streak',
  'game.bestStreak': 'Best',
  'game.played': 'Played',
  'game.score': 'Score',
  'game.round': 'Round {current} of {total}',

  // Higher / Lower
  'game.hl.prompt': 'Which country has the higher value?',
  'game.hl.chooseHigher': 'Select higher',
  'game.hl.correct': 'Correct',
  'game.hl.incorrect': 'Incorrect',
  'game.hl.tie': 'Exact tie',
  'game.hl.nextRound': 'Next round',
  'game.hl.viewSummary': 'View summary',
  'game.hl.sourceYear': '{source} · {year}',

  // Curve Mystery
  'game.cm.prompt': 'Identify the mystery nation from its historical curves',
  'game.cm.cluesRevealed': '{count} of {total} clues revealed',
  'game.cm.revealClue': 'Reveal next clue',
  'game.cm.allCluesRevealed': 'All clues revealed',
  'game.cm.chooseCountry': 'Select your guess',
  'game.cm.searchPlaceholder': 'Or search any country…',
  'game.cm.submitGuess': 'Submit guess',
  'game.cm.correct': 'Spot on — {country}!',
  'game.cm.incorrect': 'The mystery nation was {country}.',
  'game.cm.inspectInAtlas': 'Inspect in Atlas',
  'game.cm.nextRound': 'Next mystery',

  // Game Summary
  'game.summary.title': 'Challenge Complete',
  'game.summary.scoreLine': 'You scored {score} out of {total}',
  'game.summary.copyResult': 'Copy Result',
  'game.summary.copied': 'Result copied!',
  'game.summary.playPractice': 'Play Practice Round',
  'game.summary.backToAtlas': 'Back to Atlas',
  'game.summary.dailyCompleted': 'Daily challenge completed — come back tomorrow for a new set.',

  // General / Loading / Errors
  'common.loading': 'Loading live OneStats dataset…',
  'common.retry': 'Retry',
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.errorLoad': 'Could not load the OneStats dataset.',
  'common.footerAttribution':
    'Live open data via OneStats API (onestats.org) — World Bank WDI, IMF WEO, World Bank CCKP / Copernicus ERA5 & CMIP6 SSP2-4.5, Ember.',
} as const;
