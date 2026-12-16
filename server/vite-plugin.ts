import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { OneStatsService } from './onestats-service';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function createApiMiddleware(service: OneStatsService) {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ): Promise<void> => {
    const rawUrl = req.url ?? '';
    if (!rawUrl.startsWith('/api/onestats')) {
      next();
      return;
    }

    const url = new URL(rawUrl, 'http://localhost');
    const refresh =
      url.searchParams.get('refresh') === '1' ||
      url.searchParams.get('refresh') === 'true';

    try {
      if (url.pathname === '/api/onestats/health') {
        sendJson(res, 200, { ok: true, service: 'onestats-atlas-proxy' });
        return;
      }

      if (url.pathname === '/api/onestats/bundle') {
        const started = Date.now();
        const bundle = await service.getBundle(refresh);
        res.setHeader('X-OneStats-Source', bundle.source);
        res.setHeader('X-Response-Time-Ms', String(Date.now() - started));
        sendJson(res, 200, bundle);
        return;
      }

      if (url.pathname === '/api/onestats/search') {
        const q = url.searchParams.get('q') ?? '';
        const limitParam = url.searchParams.get('limit');
        const limit = limitParam !== null ? Number(limitParam) : undefined;
        const source = url.searchParams.get('source') ?? undefined;
        const result = await service.searchIndicators(q, {
          limit: limit !== undefined && Number.isFinite(limit) ? limit : undefined,
          source,
          refresh,
        });
        sendJson(res, 200, result);
        return;
      }

      const indicatorPrefix = '/api/onestats/indicator/';
      if (url.pathname.startsWith(indicatorPrefix)) {
        const indicatorId = decodeURIComponent(
          url.pathname.slice(indicatorPrefix.length)
        );
        if (!indicatorId) {
          sendJson(res, 400, { error: 'Missing indicator ID' });
          return;
        }
        const series = await service.getIndicator(indicatorId, refresh);
        sendJson(res, 200, series);
        return;
      }

      sendJson(res, 404, { error: `Unknown API route: ${url.pathname}` });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unexpected proxy error';
      sendJson(res, 502, { error: message });
    }
  };
}

/**
 * Vite plugin that attaches the OneStats caching proxy middleware at /api/onestats/*
 * in both `vite dev` and `vite preview`.
 */
export function onestatsProxyPlugin(): Plugin {
  const service = new OneStatsService();
  const middleware = createApiMiddleware(service);

  return {
    name: 'onestats-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
    },
  };
}
