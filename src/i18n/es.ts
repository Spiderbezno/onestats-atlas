import type { TranslationDictionary } from './types';

export const es: TranslationDictionary = {
  // Brand & Masthead
  'app.title': 'OneStats Atlas',
  'app.subtitle': 'Comparador global de reubicación e inversión',
  'masthead.source.live': 'API OneStats en vivo',
  'masthead.source.cache': 'API OneStats (caché)',
  'masthead.source.snapshot': 'Instantánea verificada de OneStats',
  'masthead.source.connecting': 'Conectando con OneStats',
  'masthead.nationsRanked': '{eligible} de {total} países clasificados',
  'masthead.liveIndicators': '{count} indicadores en vivo',
  'masthead.refresh': 'Actualizar datos',
  'masthead.refreshing': 'Actualizando',
  'masthead.refreshTooltip': 'Obtener observaciones recientes desde la API de OneStats',
  'masthead.shareIndex': 'Compartir índice',
  'masthead.linkCopied': 'Enlace copiado',
  'masthead.exportTop3': 'Exportar Top 3 PNG',
  'masthead.exporting': 'Exportando…',
  'masthead.languageLabel': 'Idioma',

  // Mode Switcher
  'nav.atlas': 'Atlas',
  'nav.dailyGame': 'Desafío Diario',

  // Regions
  'region.Global': 'Global',
  'region.Europe': 'Europa',
  'region.Americas': 'América',
  'region.Asia-Pacific': 'Asia-Pacífico',
  'region.Africa': 'África',
  'region.MENA': 'Medio Oriente y Norte de África',

  // Confidence Tiers
  'confidence.High': 'Confianza alta',
  'confidence.Medium': 'Confianza media',
  'confidence.Low': 'Confianza baja',
  'confidence.short.High': 'Alta',
  'confidence.short.Medium': 'Media',
  'confidence.short.Low': 'Baja',

  // Scoring Directions
  'direction.higher_is_better': 'Mayor es mejor',
  'direction.lower_is_better': 'Menor es mejor',
  'direction.target_range': 'Rango objetivo',

  // Trend Status
  'trend.improving': 'En mejora',
  'trend.worsening': 'En deterioro',
  'trend.stable': 'Estable',

  // Pillars
  'pillar.macro.title': 'Macroeconomía y Poder Adquisitivo',
  'pillar.macro.shortTitle': 'Macro',
  'pillar.macro.description':
    'Niveles de ingreso, poder adquisitivo, dinamismo del crecimiento económico y estabilidad de precios.',
  'pillar.quality_of_life.title': 'Calidad de Vida y Demografía',
  'pillar.quality_of_life.shortTitle': 'Calidad de Vida',
  'pillar.quality_of_life.description':
    'Longevidad, inversión en salud, capital humano y vitalidad demográfica.',
  'pillar.digital.title': 'Infraestructura Digital y Moderna',
  'pillar.digital.shortTitle': 'Digital',
  'pillar.digital.description':
    'Penetración de internet, conectividad de banda ancha fija, alcance móvil y suministro eléctrico confiable.',
  'pillar.openness.title': 'Apertura Económica y Comercio',
  'pillar.openness.shortTitle': 'Apertura',
  'pillar.openness.description':
    'Flujos de inversión extranjera, integración comercial, apertura arancelaria y conectividad global.',
  'pillar.climate.title': 'Clima y Resiliencia 2040',
  'pillar.climate.shortTitle': 'Clima 2040',
  'pillar.climate.description':
    'Confort térmico actual, exposición al calor extremo y trayectoria proyectada de calentamiento hacia 2040.',

  // Presets
  'preset.balanced.name': 'Equilibrado Global',
  'preset.balanced.shortName': 'Equilibrado',
  'preset.balanced.tagline': 'Peso equitativo entre los cinco pilares nacionales',
  'preset.balanced.description':
    'Línea base neutral que asigna igual influencia al poder adquisitivo, la calidad de vida, la preparación digital, la apertura económica y la resiliencia climática 2040.',
  'preset.digital_nomad.name': 'Nómada Digital',
  'preset.digital_nomad.shortName': 'Nómada Digital',
  'preset.digital_nomad.tagline': 'Conectividad, habitabilidad y clima templado en primer lugar',
  'preset.digital_nomad.description':
    'Prioriza la infraestructura digital de alta velocidad, la calidad de vida cotidiana y un clima confortable durante todo el año para profesionales remotos.',
  'preset.family_stability.name': 'Familia y Estabilidad',
  'preset.family_stability.shortName': 'Familia y Estabilidad',
  'preset.family_stability.tagline': 'Longevidad, estabilidad macroeconómica y bases seguras a largo plazo',
  'preset.family_stability.description':
    'Enfatiza la atención sanitaria, la esperanza de vida, la previsibilidad económica y las condiciones climáticas moderadas para una reubicación estable.',
  'preset.long_term_investor.name': 'Inversor a Largo Plazo',
  'preset.long_term_investor.shortName': 'Inversor',
  'preset.long_term_investor.tagline': 'Dinamismo económico, apertura comercial y profundidad de capital',
  'preset.long_term_investor.description':
    'Se centra en los fundamentos macroeconómicos, la apertura a la inversión extranjera, la integración comercial y la infraestructura moderna para asignar capital.',
  'preset.climate_2040.name': 'Resiliencia Climática 2040',
  'preset.climate_2040.shortName': 'Clima 2040',
  'preset.climate_2040.tagline': 'Confort térmico a futuro y baja exposición al calor extremo',
  'preset.climate_2040.description':
    'Pondera fuertemente la trayectoria climática hacia 2040, el confort térmico y la capacidad institucional de adaptación en las próximas décadas.',
  'preset.custom.name': 'Índice Personalizado',
  'preset.custom.shortName': 'Personalizado',
  'preset.custom.tagline': 'Ponderación de pilares definida por el usuario',
  'preset.custom.description':
    'Un perfil de ponderación configurado manualmente en el Estudio de Pesos.',

  // 17 Indicators
  'indicator.wb:NY.GDP.PCAP.PP.CD.title': 'PIB per cápita (PPA)',
  'indicator.wb:NY.GDP.PCAP.PP.CD.shortTitle': 'PIB / Cápita',
  'indicator.wb:NY.GDP.PCAP.PP.CD.description':
    'Producto interno bruto por habitante convertido a dólares internacionales mediante paridad de poder adquisitivo.',

  'indicator.imf:NGDP_RPCH.title': 'Crecimiento del PIB Real',
  'indicator.imf:NGDP_RPCH.shortTitle': 'Crecimiento PIB',
  'indicator.imf:NGDP_RPCH.description':
    'Variación porcentual anual del producto interno bruto a precios constantes.',

  'indicator.imf:PCPIPCH.title': 'Inflación de Precios al Consumidor',
  'indicator.imf:PCPIPCH.shortTitle': 'Inflación',
  'indicator.imf:PCPIPCH.description':
    'Tasa promedio anual de inflación al consumidor; la inflación moderada (1,5 %–3,0 %) obtiene la mayor puntuación.',

  'indicator.wb:SL.UEM.TOTL.ZS.title': 'Tasa de Desempleo',
  'indicator.wb:SL.UEM.TOTL.ZS.shortTitle': 'Desempleo',
  'indicator.wb:SL.UEM.TOTL.ZS.description':
    'Proporción de la fuerza laboral total sin empleo, disponible y en búsqueda activa de trabajo (estimación OIT).',

  'indicator.wb:SP.DYN.LE00.IN.title': 'Esperanza de Vida al Nacer',
  'indicator.wb:SP.DYN.LE00.IN.shortTitle': 'Esperanza de Vida',
  'indicator.wb:SP.DYN.LE00.IN.description':
    'Número promedio de años que se espera viva un recién nacido si se mantienen los patrones de mortalidad vigentes.',

  'indicator.wb:SH.XPD.CHEX.GD.ZS.title': 'Gasto en Salud (% del PIB)',
  'indicator.wb:SH.XPD.CHEX.GD.ZS.shortTitle': 'Gasto en Salud',
  'indicator.wb:SH.XPD.CHEX.GD.ZS.description':
    'Gasto corriente público y privado en atención sanitaria como porcentaje del producto interno bruto.',

  'indicator.wb:VC.IHR.PSRC.P5.title': 'Tasa de Homicidios Intencionales',
  'indicator.wb:VC.IHR.PSRC.P5.shortTitle': 'Tasa de Homicidios',
  'indicator.wb:VC.IHR.PSRC.P5.description':
    'Homicidios intencionales por cada 100.000 habitantes; indicador clave de seguridad personal y Estado de derecho.',

  'indicator.wb:SE.TER.ENRR.title': 'Matrícula en Educación Superior',
  'indicator.wb:SE.TER.ENRR.shortTitle': 'Educ. Superior',
  'indicator.wb:SE.TER.ENRR.description':
    'Tasa bruta de matrícula en educación terciaria, reflejando profundidad de talento y acceso universitario.',

  'indicator.wb:IT.NET.USER.ZS.title': 'Usuarios de Internet',
  'indicator.wb:IT.NET.USER.ZS.shortTitle': 'Acceso Internet',
  'indicator.wb:IT.NET.USER.ZS.description': 'Porcentaje de personas que utilizan internet.',

  'indicator.wb:IT.NET.BBND.P2.title': 'Suscripciones de Banda Ancha Fija',
  'indicator.wb:IT.NET.BBND.P2.shortTitle': 'Banda Ancha',
  'indicator.wb:IT.NET.BBND.P2.description':
    'Suscripciones fijas de banda ancha de alta velocidad por cada 100 habitantes; clave para el trabajo remoto confiable.',

  'indicator.wb:EG.ELC.ACCS.ZS.title': 'Acceso a la Electricidad',
  'indicator.wb:EG.ELC.ACCS.ZS.shortTitle': 'Electricidad',
  'indicator.wb:EG.ELC.ACCS.ZS.description':
    'Porcentaje de la población con acceso confiable al suministro eléctrico.',

  'indicator.wb:NE.TRD.GNFS.ZS.title': 'Apertura Comercial (% del PIB)',
  'indicator.wb:NE.TRD.GNFS.ZS.shortTitle': 'Comercio / PIB',
  'indicator.wb:NE.TRD.GNFS.ZS.description':
    'Suma de exportaciones e importaciones de bienes y servicios medida como proporción del PIB.',

  'indicator.wb:BX.KLT.DINV.WD.GD.ZS.title': 'Inversión Extranjera Directa (% del PIB)',
  'indicator.wb:BX.KLT.DINV.WD.GD.ZS.shortTitle': 'IED Neta',
  'indicator.wb:BX.KLT.DINV.WD.GD.ZS.description':
    'Entradas netas de inversión extranjera directa como porcentaje del PIB, indicador de confianza inversora.',

  'indicator.wb:TM.TAX.MRCH.WM.AR.ZS.title': 'Arancel Aplicado (Media Ponderada)',
  'indicator.wb:TM.TAX.MRCH.WM.AR.ZS.shortTitle': 'Tasa Arancelaria',
  'indicator.wb:TM.TAX.MRCH.WM.AR.ZS.description':
    'Tasa arancelaria media ponderada aplicada a todos los productos comercializados; valores menores indican menos barreras.',

  'indicator.cckp:tas.title': 'Temperatura Media Anual',
  'indicator.cckp:tas.shortTitle': 'Temp. Media',
  'indicator.cckp:tas.description':
    'Temperatura media anual observada del aire en superficie (combinada con la proyección de calentamiento SSP2-4.5 a 2040).',

  'indicator.cckp:hd35.ssp245.title': 'Días Calurosos Proyectados >35 °C (2040)',
  'indicator.cckp:hd35.ssp245.shortTitle': 'Días >35 °C (2040)',
  'indicator.cckp:hd35.ssp245.description':
    'Número anual proyectado de días que superan los 35 °C en 2040 bajo el escenario intermedio SSP2-4.5.',

  'indicator.ember:clean.share.title': 'Electricidad Limpia (% del Total)',
  'indicator.ember:clean.share.shortTitle': 'Energía Limpia',
  'indicator.ember:clean.share.description':
    'Proporción de la generación eléctrica total producida a partir de fuentes bajas en carbono (renovables y nuclear).',

  // Weight Studio
  'studio.title': 'Estudio de Pesos',
  'studio.subtitle': 'Calibre su índice compuesto',
  'studio.presets': 'Perfiles',
  'studio.pillarWeights': 'Ponderación de Pilares',
  'studio.resetWeights': 'Restablecer',
  'studio.regionFilter': 'Filtro Regional',
  'studio.idealTemp': 'Temperatura Media Ideal',
  'studio.idealTempHint': 'Los países dentro de ±2 °C de su objetivo obtienen 100 en confort térmico.',
  'studio.minCoverage': 'Cobertura Mínima de Datos',
  'studio.minCoverageHint': 'Excluir países con menos del {pct}% de indicadores reportados.',
  'studio.customIndicators': 'Indicadores Personalizados OneStats',
  'studio.addIndicator': '+ Añadir indicador OneStats',
  'studio.removeIndicator': 'Eliminar indicador personalizado',
  'studio.customCount': '{count} añadidos',
  'studio.indicatorsCount': '{count} indicadores',

  // Map
  'map.title': 'Índice Compuesto Global',
  'map.legend.score': 'Puntuación Compuesta (0–100)',
  'map.legend.noData': 'Sin datos / Cobertura insuficiente',
  'map.legend.filtered': 'Fuera del filtro regional',
  'map.tooltip.rank': 'Puesto #{rank}',
  'map.tooltip.unranked': 'Sin clasificar',
  'map.tooltip.coverage': 'Cobertura {pct}',
  'map.tooltip.clickInspect': 'Haga clic para ver el expediente',
  'map.resetView': 'Restablecer vista',

  // Leaderboard
  'leaderboard.title': 'Clasificación de Países',
  'leaderboard.subtitle': '{count} países clasificados',
  'leaderboard.searchPlaceholder': 'Filtrar países por nombre o código ISO…',
  'leaderboard.col.rank': 'Puesto',
  'leaderboard.col.country': 'País',
  'leaderboard.col.score': 'Índice',
  'leaderboard.col.pillars': 'Perfil por Pilares',
  'leaderboard.col.coverage': 'Cobertura',
  'leaderboard.col.strength': 'Mayor Fortaleza',
  'leaderboard.col.compare': 'Comparar',
  'leaderboard.pin': 'Fijar para comparar',
  'leaderboard.pinned': 'Fijado',
  'leaderboard.unpin': 'Quitar de la comparación',
  'leaderboard.compareButton': 'Comparar ({count})',
  'leaderboard.maxPinned': 'Se pueden comparar hasta 3 países a la vez',
  'leaderboard.empty': 'Ningún país cumple con el filtro y el umbral de cobertura actuales.',
  'leaderboard.showAll': 'Mostrar todos ({count})',
  'leaderboard.showTop': 'Mostrar principales {count}',
  'leaderboard.medianScore': 'Mediana: {score}',
  'leaderboard.avgCoverage': 'Cobertura prom.: {pct}',

  // Country Dossier
  'dossier.close': 'Cerrar expediente',
  'dossier.compositeScore': 'Puntuación Compuesta',
  'dossier.regionalRank': 'Puesto Regional',
  'dossier.globalRank': 'Puesto Global',
  'dossier.coverage': 'Cobertura de Datos',
  'dossier.confidence': 'Confianza',
  'dossier.pillarBreakdown': 'Desglose por Pilares',
  'dossier.indicatorDetails': 'Observaciones por Indicador',
  'dossier.weight': 'Peso {pct}%',
  'dossier.percentile': 'Percentil {pct}',
  'dossier.projection2040': 'Proy. 2040',
  'dossier.latestYear': 'Último dato: {year}',
  'dossier.noData': 'Sin observación',
  'dossier.pinToCompare': 'Fijar para comparar',
  'dossier.pinnedToCompare': 'Fijado para comparar',
  'dossier.topStrength': 'Principal fortaleza',
  'dossier.topWeakness': 'Punto a vigilar',
  'dossier.indicatorsAvailable': '{available} de {total} indicadores',

  // Head-to-Head Comparison
  'compare.title': 'Comparación Directa',
  'compare.subtitle': 'Análisis lado a lado de los países fijados',
  'compare.close': 'Cerrar comparación',
  'compare.clearAll': 'Limpiar todo',
  'compare.exportPng': 'Exportar PNG',
  'compare.overallLeader': 'Líder General',
  'compare.pillarComparison': 'Comparación por Pilares',
  'compare.indicatorComparison': 'Comparación por Indicadores',
  'compare.keyAdvantages': 'Ventajas Clave',
  'compare.leader': 'Líder',
  'compare.spread': 'Brecha',
  'compare.leadBy': '+{pts} pts',
  'compare.empty': 'Fije entre 2 y 3 países desde el mapa o la tabla para compararlos lado a lado.',
  'compare.needMore': 'Fije al menos un país adicional para ejecutar una comparación directa.',
  'compare.removeCountry': 'Quitar {name}',

  // Custom Indicator Search Modal
  'searchModal.title': 'Añadir Indicador OneStats',
  'searchModal.subtitle':
    'Busque indicadores globales en vivo en el catálogo de OneStats e intégrelos en su índice.',
  'searchModal.placeholder': 'Buscar indicadores (ej. solar, CO2, alfabetización, turismo)…',
  'searchModal.searching': 'Buscando en el catálogo de OneStats…',
  'searchModal.emptyQuery': 'Escriba una palabra clave para buscar indicadores en vivo.',
  'searchModal.noResults': 'No se encontraron indicadores para «{query}».',
  'searchModal.selectPillar': 'Pilar de destino',
  'searchModal.selectDirection': 'Dirección de puntuación',
  'searchModal.add': 'Añadir al Atlas',
  'searchModal.adding': 'Obteniendo serie…',
  'searchModal.added': 'Añadido',
  'searchModal.alreadyInAtlas': 'Ya está en el Atlas',
  'searchModal.close': 'Cerrar ventana',
  'searchModal.errorSearch': 'No se pudo buscar en OneStats en este momento. Inténtelo de nuevo.',
  'searchModal.errorFetch': 'No se pudo cargar la serie para este indicador.',
  'searchModal.resultsCount': '{count} resultados',

  // Export Cards
  'export.top3.kicker': 'ONESTATS ATLAS · ÍNDICE EDITORIAL',
  'export.top3.title': 'Los 3 Países Mejor Clasificados',
  'export.top3.profile': 'Perfil',
  'export.top3.region': 'Región',
  'export.top3.weights': 'Ponderación de Pilares',
  'export.top3.score': 'Índice',
  'export.top3.coverage': '{pct}% cobertura',
  'export.top3.nationsRanked': '{count} países clasificados',
  'export.top3.empty': 'Ningún país clasificado coincide con los filtros actuales.',

  'export.compare.kicker': 'ONESTATS ATLAS · COMPARACIÓN DIRECTA',
  'export.compare.title': 'Comparativa de Países',
  'export.compare.leader': 'Líder General',
  'export.compare.pillars': 'Puntuación por Pilares (0–100)',
  'export.compare.advantages': 'Ventajas Clave',
  'export.compare.composite': 'Índice',
  'export.compare.noAdvantages': 'Perfil equilibrado',

  'export.footer.attribution': 'Datos vía API OneStats (onestats.org) · Banco Mundial, FMI, CCKP, Ember',
  'export.footer.generated': 'Generado el {date}',

  // Daily Game
  'game.title': 'Desafío Diario OneStats',
  'game.subtitle': 'Ponga a prueba su intuición global con observaciones verificadas de OneStats.',
  'game.mode.higherLower': 'Mayor / Menor',
  'game.mode.curveMystery': 'Curva Misteriosa',
  'game.dailyBadge': 'Diario · {date}',
  'game.practiceBadge': 'Modo Práctica',
  'game.switchToDaily': 'Desafío Diario',
  'game.switchToPractice': 'Modo Práctica',
  'game.streak': 'Racha',
  'game.bestStreak': 'Mejor',
  'game.played': 'Jugados',
  'game.score': 'Puntuación',
  'game.round': 'Ronda {current} de {total}',

  // Higher / Lower
  'game.hl.prompt': '¿Qué país tiene el valor más alto?',
  'game.hl.chooseHigher': 'Elegir mayor',
  'game.hl.correct': 'Correcto',
  'game.hl.incorrect': 'Incorrecto',
  'game.hl.tie': 'Empate exacto',
  'game.hl.nextRound': 'Siguiente ronda',
  'game.hl.viewSummary': 'Ver resumen',
  'game.hl.sourceYear': '{source} · {year}',

  // Curve Mystery
  'game.cm.prompt': 'Identifique el país misterioso a partir de sus curvas históricas',
  'game.cm.cluesRevealed': '{count} de {total} pistas reveladas',
  'game.cm.revealClue': 'Revelar siguiente pista',
  'game.cm.allCluesRevealed': 'Todas las pistas reveladas',
  'game.cm.chooseCountry': 'Seleccione su respuesta',
  'game.cm.searchPlaceholder': 'O busque cualquier país…',
  'game.cm.submitGuess': 'Enviar respuesta',
  'game.cm.correct': '¡Exacto — {country}!',
  'game.cm.incorrect': 'El país misterioso era {country}.',
  'game.cm.inspectInAtlas': 'Ver en el Atlas',
  'game.cm.nextRound': 'Siguiente misterio',

  // Game Summary
  'game.summary.title': 'Desafío Completado',
  'game.summary.scoreLine': 'Obtuvo {score} de {total}',
  'game.summary.copyResult': 'Copiar resultado',
  'game.summary.copied': '¡Resultado copiado!',
  'game.summary.playPractice': 'Jugar ronda de práctica',
  'game.summary.backToAtlas': 'Volver al Atlas',
  'game.summary.dailyCompleted':
    'Desafío diario completado — regrese mañana para un nuevo conjunto.',

  // General / Loading / Errors
  'common.loading': 'Cargando conjunto de datos de OneStats en vivo…',
  'common.retry': 'Reintentar',
  'common.close': 'Cerrar',
  'common.cancel': 'Cancelar',
  'common.errorLoad': 'No se pudo cargar el conjunto de datos de OneStats.',
  'common.footerAttribution':
    'Datos abiertos en vivo vía API OneStats (onestats.org) — Banco Mundial WDI, FMI WEO, Banco Mundial CCKP / Copernicus ERA5 y CMIP6 SSP2-4.5, Ember.',
};
