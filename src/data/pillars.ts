import type { PillarDefinition, PillarId } from './types';

export const PILLARS: PillarDefinition[] = [
  {
    id: 'macro',
    title: 'Macroeconomics & Purchasing Power',
    shortTitle: 'Macro',
    description:
      'Income levels, purchasing power, economic growth momentum, and price stability.',
    color: '#1E5B63',
  },
  {
    id: 'quality_of_life',
    title: 'Quality of Life & Demographics',
    shortTitle: 'Quality of Life',
    description:
      'Longevity, healthcare investment, human capital, and demographic vitality.',
    color: '#2F7D6D',
  },
  {
    id: 'digital',
    title: 'Digital & Modern Infrastructure',
    shortTitle: 'Digital',
    description:
      'Internet penetration, fixed broadband connectivity, mobile reach, and reliable power.',
    color: '#3B6E8C',
  },
  {
    id: 'openness',
    title: 'Economic Openness & Trade',
    shortTitle: 'Openness',
    description:
      'Foreign investment flows, trade integration, tariff openness, and global connectivity.',
    color: '#A86A2A',
  },
  {
    id: 'climate',
    title: 'Climate & 2040 Resilience',
    shortTitle: 'Climate 2040',
    description:
      'Current thermal comfort, extreme heat exposure, and 2040 projected warming trajectory.',
    color: '#C84B31',
  },
];

export const PILLAR_BY_ID: Record<PillarId, PillarDefinition> = Object.fromEntries(
  PILLARS.map((pillar) => [pillar.id, pillar])
) as Record<PillarId, PillarDefinition>;
