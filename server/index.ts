import express from 'express';
import path from 'node:path';
import { OneStatsService } from './onestats-service';

const PORT = Number(process.env.PORT ?? 4173);
const DIST_DIR = path.resolve(process.cwd(), 'dist');

export function createApp(service = new OneStatsService()) {
  const app = express();

  app.get('/api/onestats/health', (_req, res) => {
    res.json({ ok: true, service: 'onestats-atlas-express' });
  });

  app.get('/api/onestats/bundle', async (req, res) => {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const started = Date.now();
    try {
      const bundle = await service.getBundle(refresh);
      res.setHeader('X-OneStats-Source', bundle.source);
      res.setHeader('X-Response-Time-Ms', String(Date.now() - started));
      res.json(bundle);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load dataset bundle';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/onestats/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const limitRaw =
      typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
    const source =
      typeof req.query.source === 'string' ? req.query.source : undefined;
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';

    try {
      const result = await service.searchIndicators(q, {
        limit: limitRaw !== undefined && Number.isFinite(limitRaw) ? limitRaw : undefined,
        source,
        refresh,
      });
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to search OneStats indicators';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/onestats/indicator/:id', async (req, res) => {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    try {
      const series = await service.getIndicator(req.params.id, refresh);
      res.json(series);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load indicator series';
      res.status(502).json({ error: message });
    }
  });

  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`OneStats Atlas server listening on http://localhost:${PORT}`);
  });
}
