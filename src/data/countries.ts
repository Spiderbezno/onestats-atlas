import type { CountryMetadata, RegionId } from './types';

/**
 * Authoritative country metadata table with ISO 3166-1 alpha-3, alpha-2,
 * zero-padded 3-digit numeric codes (matching world-atlas/countries-110m.json),
 * standard English names, and geographic regions.
 */
export const COUNTRIES: CountryMetadata[] = [
  // Europe
  { iso3: 'ALB', iso2: 'AL', numericCode: '008', name: 'Albania', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'AND', iso2: 'AD', numericCode: '020', name: 'Andorra', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'AUT', iso2: 'AT', numericCode: '040', name: 'Austria', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'BLR', iso2: 'BY', numericCode: '112', name: 'Belarus', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'BEL', iso2: 'BE', numericCode: '056', name: 'Belgium', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'BIH', iso2: 'BA', numericCode: '070', name: 'Bosnia and Herzegovina', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'BGR', iso2: 'BG', numericCode: '100', name: 'Bulgaria', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'HRV', iso2: 'HR', numericCode: '191', name: 'Croatia', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'CYP', iso2: 'CY', numericCode: '196', name: 'Cyprus', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'CZE', iso2: 'CZ', numericCode: '203', name: 'Czechia', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'DNK', iso2: 'DK', numericCode: '208', name: 'Denmark', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'EST', iso2: 'EE', numericCode: '233', name: 'Estonia', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'FIN', iso2: 'FI', numericCode: '246', name: 'Finland', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'FRA', iso2: 'FR', numericCode: '250', name: 'France', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'DEU', iso2: 'DE', numericCode: '276', name: 'Germany', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'GRC', iso2: 'GR', numericCode: '300', name: 'Greece', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'HUN', iso2: 'HU', numericCode: '348', name: 'Hungary', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'ISL', iso2: 'IS', numericCode: '352', name: 'Iceland', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'IRL', iso2: 'IE', numericCode: '372', name: 'Ireland', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'ITA', iso2: 'IT', numericCode: '380', name: 'Italy', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'XKX', iso2: 'XK', numericCode: '983', name: 'Kosovo', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'LVA', iso2: 'LV', numericCode: '428', name: 'Latvia', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'LIE', iso2: 'LI', numericCode: '438', name: 'Liechtenstein', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'LTU', iso2: 'LT', numericCode: '440', name: 'Lithuania', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'LUX', iso2: 'LU', numericCode: '442', name: 'Luxembourg', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'MLT', iso2: 'MT', numericCode: '470', name: 'Malta', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'MDA', iso2: 'MD', numericCode: '498', name: 'Moldova', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'MCO', iso2: 'MC', numericCode: '492', name: 'Monaco', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'MNE', iso2: 'ME', numericCode: '499', name: 'Montenegro', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'NLD', iso2: 'NL', numericCode: '528', name: 'Netherlands', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'MKD', iso2: 'MK', numericCode: '807', name: 'North Macedonia', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'NOR', iso2: 'NO', numericCode: '578', name: 'Norway', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'POL', iso2: 'PL', numericCode: '616', name: 'Poland', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'PRT', iso2: 'PT', numericCode: '620', name: 'Portugal', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'ROU', iso2: 'RO', numericCode: '642', name: 'Romania', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'RUS', iso2: 'RU', numericCode: '643', name: 'Russia', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'SMR', iso2: 'SM', numericCode: '674', name: 'San Marino', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'SRB', iso2: 'RS', numericCode: '688', name: 'Serbia', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'SVK', iso2: 'SK', numericCode: '703', name: 'Slovakia', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'SVN', iso2: 'SI', numericCode: '705', name: 'Slovenia', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'ESP', iso2: 'ES', numericCode: '724', name: 'Spain', region: 'Europe', subregion: 'Southern Europe' },
  { iso3: 'SWE', iso2: 'SE', numericCode: '752', name: 'Sweden', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'CHE', iso2: 'CH', numericCode: '756', name: 'Switzerland', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'UKR', iso2: 'UA', numericCode: '804', name: 'Ukraine', region: 'Europe', subregion: 'Eastern Europe' },
  { iso3: 'GBR', iso2: 'GB', numericCode: '826', name: 'United Kingdom', region: 'Europe', subregion: 'Northern Europe' },

  // Americas
  { iso3: 'ATG', iso2: 'AG', numericCode: '028', name: 'Antigua and Barbuda', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'ARG', iso2: 'AR', numericCode: '032', name: 'Argentina', region: 'Americas', subregion: 'South America' },
  { iso3: 'BHS', iso2: 'BS', numericCode: '044', name: 'Bahamas', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'BRB', iso2: 'BB', numericCode: '052', name: 'Barbados', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'BLZ', iso2: 'BZ', numericCode: '084', name: 'Belize', region: 'Americas', subregion: 'Central America' },
  { iso3: 'BOL', iso2: 'BO', numericCode: '068', name: 'Bolivia', region: 'Americas', subregion: 'South America' },
  { iso3: 'BRA', iso2: 'BR', numericCode: '076', name: 'Brazil', region: 'Americas', subregion: 'South America' },
  { iso3: 'CAN', iso2: 'CA', numericCode: '124', name: 'Canada', region: 'Americas', subregion: 'North America' },
  { iso3: 'CHL', iso2: 'CL', numericCode: '152', name: 'Chile', region: 'Americas', subregion: 'South America' },
  { iso3: 'COL', iso2: 'CO', numericCode: '170', name: 'Colombia', region: 'Americas', subregion: 'South America' },
  { iso3: 'CRI', iso2: 'CR', numericCode: '188', name: 'Costa Rica', region: 'Americas', subregion: 'Central America' },
  { iso3: 'CUB', iso2: 'CU', numericCode: '192', name: 'Cuba', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'DMA', iso2: 'DM', numericCode: '212', name: 'Dominica', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'DOM', iso2: 'DO', numericCode: '214', name: 'Dominican Republic', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'ECU', iso2: 'EC', numericCode: '218', name: 'Ecuador', region: 'Americas', subregion: 'South America' },
  { iso3: 'SLV', iso2: 'SV', numericCode: '222', name: 'El Salvador', region: 'Americas', subregion: 'Central America' },
  { iso3: 'GRD', iso2: 'GD', numericCode: '308', name: 'Grenada', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'GTM', iso2: 'GT', numericCode: '320', name: 'Guatemala', region: 'Americas', subregion: 'Central America' },
  { iso3: 'GUY', iso2: 'GY', numericCode: '328', name: 'Guyana', region: 'Americas', subregion: 'South America' },
  { iso3: 'HTI', iso2: 'HT', numericCode: '332', name: 'Haiti', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'HND', iso2: 'HN', numericCode: '340', name: 'Honduras', region: 'Americas', subregion: 'Central America' },
  { iso3: 'JAM', iso2: 'JM', numericCode: '388', name: 'Jamaica', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'MEX', iso2: 'MX', numericCode: '484', name: 'Mexico', region: 'Americas', subregion: 'North America' },
  { iso3: 'NIC', iso2: 'NI', numericCode: '558', name: 'Nicaragua', region: 'Americas', subregion: 'Central America' },
  { iso3: 'PAN', iso2: 'PA', numericCode: '591', name: 'Panama', region: 'Americas', subregion: 'Central America' },
  { iso3: 'PRY', iso2: 'PY', numericCode: '600', name: 'Paraguay', region: 'Americas', subregion: 'South America' },
  { iso3: 'PER', iso2: 'PE', numericCode: '604', name: 'Peru', region: 'Americas', subregion: 'South America' },
  { iso3: 'PRI', iso2: 'PR', numericCode: '630', name: 'Puerto Rico', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'KNA', iso2: 'KN', numericCode: '659', name: 'Saint Kitts and Nevis', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'LCA', iso2: 'LC', numericCode: '662', name: 'Saint Lucia', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'VCT', iso2: 'VC', numericCode: '670', name: 'Saint Vincent and the Grenadines', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'SUR', iso2: 'SR', numericCode: '740', name: 'Suriname', region: 'Americas', subregion: 'South America' },
  { iso3: 'TTO', iso2: 'TT', numericCode: '780', name: 'Trinidad and Tobago', region: 'Americas', subregion: 'Caribbean' },
  { iso3: 'USA', iso2: 'US', numericCode: '840', name: 'United States', region: 'Americas', subregion: 'North America' },
  { iso3: 'URY', iso2: 'UY', numericCode: '858', name: 'Uruguay', region: 'Americas', subregion: 'South America' },
  { iso3: 'VEN', iso2: 'VE', numericCode: '862', name: 'Venezuela', region: 'Americas', subregion: 'South America' },

  // Asia-Pacific
  { iso3: 'AFG', iso2: 'AF', numericCode: '004', name: 'Afghanistan', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'ARM', iso2: 'AM', numericCode: '051', name: 'Armenia', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'AUS', iso2: 'AU', numericCode: '036', name: 'Australia', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'AZE', iso2: 'AZ', numericCode: '031', name: 'Azerbaijan', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'BGD', iso2: 'BD', numericCode: '050', name: 'Bangladesh', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'BTN', iso2: 'BT', numericCode: '064', name: 'Bhutan', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'BRN', iso2: 'BN', numericCode: '096', name: 'Brunei', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'KHM', iso2: 'KH', numericCode: '116', name: 'Cambodia', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'CHN', iso2: 'CN', numericCode: '156', name: 'China', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'FJI', iso2: 'FJ', numericCode: '242', name: 'Fiji', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'GEO', iso2: 'GE', numericCode: '268', name: 'Georgia', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'HKG', iso2: 'HK', numericCode: '344', name: 'Hong Kong', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'IND', iso2: 'IN', numericCode: '356', name: 'India', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'IDN', iso2: 'ID', numericCode: '360', name: 'Indonesia', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'JPN', iso2: 'JP', numericCode: '392', name: 'Japan', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'KAZ', iso2: 'KZ', numericCode: '398', name: 'Kazakhstan', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'KIR', iso2: 'KI', numericCode: '296', name: 'Kiribati', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'PRK', iso2: 'KP', numericCode: '408', name: 'North Korea', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'KOR', iso2: 'KR', numericCode: '410', name: 'South Korea', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'KGZ', iso2: 'KG', numericCode: '417', name: 'Kyrgyzstan', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'LAO', iso2: 'LA', numericCode: '418', name: 'Laos', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'MAC', iso2: 'MO', numericCode: '446', name: 'Macao', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'MYS', iso2: 'MY', numericCode: '458', name: 'Malaysia', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'MDV', iso2: 'MV', numericCode: '462', name: 'Maldives', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'MHL', iso2: 'MH', numericCode: '584', name: 'Marshall Islands', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'FSM', iso2: 'FM', numericCode: '583', name: 'Micronesia', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'MNG', iso2: 'MN', numericCode: '496', name: 'Mongolia', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'MMR', iso2: 'MM', numericCode: '104', name: 'Myanmar', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'NRU', iso2: 'NR', numericCode: '520', name: 'Nauru', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'NPL', iso2: 'NP', numericCode: '524', name: 'Nepal', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'NZL', iso2: 'NZ', numericCode: '554', name: 'New Zealand', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'PAK', iso2: 'PK', numericCode: '586', name: 'Pakistan', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'PLW', iso2: 'PW', numericCode: '585', name: 'Palau', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'PNG', iso2: 'PG', numericCode: '598', name: 'Papua New Guinea', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'PHL', iso2: 'PH', numericCode: '608', name: 'Philippines', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'WSM', iso2: 'WS', numericCode: '882', name: 'Samoa', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'SGP', iso2: 'SG', numericCode: '702', name: 'Singapore', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'SLB', iso2: 'SB', numericCode: '090', name: 'Solomon Islands', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'LKA', iso2: 'LK', numericCode: '144', name: 'Sri Lanka', region: 'Asia-Pacific', subregion: 'South Asia' },
  { iso3: 'TWN', iso2: 'TW', numericCode: '158', name: 'Taiwan', region: 'Asia-Pacific', subregion: 'East Asia' },
  { iso3: 'TJK', iso2: 'TJ', numericCode: '762', name: 'Tajikistan', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'THA', iso2: 'TH', numericCode: '764', name: 'Thailand', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'TLS', iso2: 'TL', numericCode: '626', name: 'Timor-Leste', region: 'Asia-Pacific', subregion: 'Southeast Asia' },
  { iso3: 'TON', iso2: 'TO', numericCode: '776', name: 'Tonga', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'TKM', iso2: 'TM', numericCode: '795', name: 'Turkmenistan', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'TUV', iso2: 'TV', numericCode: '798', name: 'Tuvalu', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'UZB', iso2: 'UZ', numericCode: '860', name: 'Uzbekistan', region: 'Asia-Pacific', subregion: 'Central Asia & Caucasus' },
  { iso3: 'VUT', iso2: 'VU', numericCode: '548', name: 'Vanuatu', region: 'Asia-Pacific', subregion: 'Oceania' },
  { iso3: 'VNM', iso2: 'VN', numericCode: '704', name: 'Vietnam', region: 'Asia-Pacific', subregion: 'Southeast Asia' },

  // MENA (Middle East & North Africa)
  { iso3: 'DZA', iso2: 'DZ', numericCode: '012', name: 'Algeria', region: 'MENA', subregion: 'North Africa' },
  { iso3: 'BHR', iso2: 'BH', numericCode: '048', name: 'Bahrain', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'EGY', iso2: 'EG', numericCode: '818', name: 'Egypt', region: 'MENA', subregion: 'North Africa' },
  { iso3: 'IRN', iso2: 'IR', numericCode: '364', name: 'Iran', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'IRQ', iso2: 'IQ', numericCode: '368', name: 'Iraq', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'ISR', iso2: 'IL', numericCode: '376', name: 'Israel', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'JOR', iso2: 'JO', numericCode: '400', name: 'Jordan', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'KWT', iso2: 'KW', numericCode: '414', name: 'Kuwait', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'LBN', iso2: 'LB', numericCode: '422', name: 'Lebanon', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'LBY', iso2: 'LY', numericCode: '434', name: 'Libya', region: 'MENA', subregion: 'North Africa' },
  { iso3: 'MAR', iso2: 'MA', numericCode: '504', name: 'Morocco', region: 'MENA', subregion: 'North Africa' },
  { iso3: 'OMN', iso2: 'OM', numericCode: '512', name: 'Oman', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'PSE', iso2: 'PS', numericCode: '275', name: 'Palestine', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'QAT', iso2: 'QA', numericCode: '634', name: 'Qatar', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'SAU', iso2: 'SA', numericCode: '682', name: 'Saudi Arabia', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'SYR', iso2: 'SY', numericCode: '760', name: 'Syria', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'TUN', iso2: 'TN', numericCode: '788', name: 'Tunisia', region: 'MENA', subregion: 'North Africa' },
  { iso3: 'TUR', iso2: 'TR', numericCode: '792', name: 'Turkey', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'ARE', iso2: 'AE', numericCode: '784', name: 'United Arab Emirates', region: 'MENA', subregion: 'Middle East' },
  { iso3: 'YEM', iso2: 'YE', numericCode: '887', name: 'Yemen', region: 'MENA', subregion: 'Middle East' },

  // Sub-Saharan Africa
  { iso3: 'AGO', iso2: 'AO', numericCode: '024', name: 'Angola', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'BEN', iso2: 'BJ', numericCode: '204', name: 'Benin', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'BWA', iso2: 'BW', numericCode: '072', name: 'Botswana', region: 'Africa', subregion: 'Southern Africa' },
  { iso3: 'BFA', iso2: 'BF', numericCode: '854', name: 'Burkina Faso', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'BDI', iso2: 'BI', numericCode: '108', name: 'Burundi', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'CPV', iso2: 'CV', numericCode: '132', name: 'Cabo Verde', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'CMR', iso2: 'CM', numericCode: '120', name: 'Cameroon', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'CAF', iso2: 'CF', numericCode: '140', name: 'Central African Republic', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'TCD', iso2: 'TD', numericCode: '148', name: 'Chad', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'COM', iso2: 'KM', numericCode: '174', name: 'Comoros', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'COG', iso2: 'CG', numericCode: '178', name: 'Congo', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'COD', iso2: 'CD', numericCode: '180', name: 'DR Congo', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'CIV', iso2: 'CI', numericCode: '384', name: "Cote d'Ivoire", region: 'Africa', subregion: 'West Africa' },
  { iso3: 'DJI', iso2: 'DJ', numericCode: '262', name: 'Djibouti', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'GNQ', iso2: 'GQ', numericCode: '226', name: 'Equatorial Guinea', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'ERI', iso2: 'ER', numericCode: '232', name: 'Eritrea', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'SWZ', iso2: 'SZ', numericCode: '748', name: 'Eswatini', region: 'Africa', subregion: 'Southern Africa' },
  { iso3: 'ETH', iso2: 'ET', numericCode: '231', name: 'Ethiopia', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'GAB', iso2: 'GA', numericCode: '266', name: 'Gabon', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'GMB', iso2: 'GM', numericCode: '270', name: 'Gambia', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'GHA', iso2: 'GH', numericCode: '288', name: 'Ghana', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'GIN', iso2: 'GN', numericCode: '324', name: 'Guinea', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'GNB', iso2: 'GW', numericCode: '624', name: 'Guinea-Bissau', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'KEN', iso2: 'KE', numericCode: '404', name: 'Kenya', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'LSO', iso2: 'LS', numericCode: '426', name: 'Lesotho', region: 'Africa', subregion: 'Southern Africa' },
  { iso3: 'LBR', iso2: 'LR', numericCode: '430', name: 'Liberia', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'MDG', iso2: 'MG', numericCode: '450', name: 'Madagascar', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'MWI', iso2: 'MW', numericCode: '454', name: 'Malawi', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'MLI', iso2: 'ML', numericCode: '466', name: 'Mali', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'MRT', iso2: 'MR', numericCode: '478', name: 'Mauritania', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'MUS', iso2: 'MU', numericCode: '480', name: 'Mauritius', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'MOZ', iso2: 'MZ', numericCode: '508', name: 'Mozambique', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'NAM', iso2: 'NA', numericCode: '516', name: 'Namibia', region: 'Africa', subregion: 'Southern Africa' },
  { iso3: 'NER', iso2: 'NE', numericCode: '562', name: 'Niger', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'NGA', iso2: 'NG', numericCode: '566', name: 'Nigeria', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'RWA', iso2: 'RW', numericCode: '646', name: 'Rwanda', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'STP', iso2: 'ST', numericCode: '678', name: 'Sao Tome and Principe', region: 'Africa', subregion: 'Central Africa' },
  { iso3: 'SEN', iso2: 'SN', numericCode: '686', name: 'Senegal', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'SYC', iso2: 'SC', numericCode: '690', name: 'Seychelles', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'SLE', iso2: 'SL', numericCode: '694', name: 'Sierra Leone', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'SOM', iso2: 'SO', numericCode: '706', name: 'Somalia', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'ZAF', iso2: 'ZA', numericCode: '710', name: 'South Africa', region: 'Africa', subregion: 'Southern Africa' },
  { iso3: 'SSD', iso2: 'SS', numericCode: '728', name: 'South Sudan', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'SDN', iso2: 'SD', numericCode: '729', name: 'Sudan', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'TZA', iso2: 'TZ', numericCode: '834', name: 'Tanzania', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'TGO', iso2: 'TG', numericCode: '768', name: 'Togo', region: 'Africa', subregion: 'West Africa' },
  { iso3: 'UGA', iso2: 'UG', numericCode: '800', name: 'Uganda', region: 'Africa', subregion: 'East Africa' },
  { iso3: 'ZMB', iso2: 'ZM', numericCode: '894', name: 'Zambia', region: 'Africa', subregion: 'Southern Africa' },
  { iso3: 'ZWE', iso2: 'ZW', numericCode: '716', name: 'Zimbabwe', region: 'Africa', subregion: 'Southern Africa' },
];

export const REGIONS: RegionId[] = [
  'Europe',
  'Americas',
  'Asia-Pacific',
  'Africa',
  'MENA',
];

export const COUNTRY_BY_ISO3: Record<string, CountryMetadata> = Object.fromEntries(
  COUNTRIES.map((c) => [c.iso3, c])
);

export const COUNTRY_BY_ISO2: Record<string, CountryMetadata> = Object.fromEntries(
  COUNTRIES.map((c) => [c.iso2, c])
);

export const COUNTRY_BY_NUMERIC: Record<string, CountryMetadata> = Object.fromEntries(
  COUNTRIES.map((c) => [c.numericCode, c])
);

/**
 * Resolves an ISO3, ISO2, or numeric country code into CountryMetadata.
 */
export function resolveCountry(code: string): CountryMetadata | undefined {
  const trimmed = code.trim().toUpperCase();
  if (trimmed.length === 3 && /^\d{3}$/.test(trimmed)) {
    return COUNTRY_BY_NUMERIC[trimmed];
  }
  if (/^\d+$/.test(trimmed)) {
    return COUNTRY_BY_NUMERIC[trimmed.padStart(3, '0')];
  }
  if (trimmed.length === 3) {
    return COUNTRY_BY_ISO3[trimmed];
  }
  if (trimmed.length === 2) {
    return COUNTRY_BY_ISO2[trimmed];
  }
  return undefined;
}
