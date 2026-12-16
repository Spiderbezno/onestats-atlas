import { OneStatsService } from './onestats-service';

async function main() {
  const service = new OneStatsService();
  const started = Date.now();
  console.log('Syncing live dataset from OneStats API (https://onestats.org)...');

  const { bundle, snapshotPath } = await service.syncSnapshot();
  const elapsed = Date.now() - started;

  const indicatorIds = Object.keys(bundle.series);
  const totalObservations = indicatorIds.reduce((acc, id) => {
    const s = bundle.series[id];
    return (
      acc +
      Object.values(s.valuesByIso3).reduce((sum, c) => sum + c.series.length, 0)
    );
  }, 0);

  console.log(`Synced ${indicatorIds.length} live indicators in ${elapsed}ms.`);
  console.log(`Total country-year observations: ${totalObservations}`);
  console.log(`Fetched at: ${bundle.fetchedAt}`);
  console.log(`Snapshot saved to: ${snapshotPath}`);

  for (const ind of bundle.indicators) {
    const s = bundle.series[ind.id];
    const count = s?.countryCount ?? 0;
    const range = s?.yearRange ? `${s.yearRange[0]}-${s.yearRange[1]}` : 'none';
    console.log(`  - ${ind.id.padEnd(26)} ${String(count).padStart(3)} countries (${range})`);
  }
}

main().catch((err) => {
  console.error('Failed to sync OneStats data:', err);
  process.exit(1);
});
