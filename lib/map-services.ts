import { ApiError, readJson } from './api';
import { db } from './site-storage';

const CLIENT_ID = 'chatgpt-running-route-tracker';

const endpoints = {
  search: 'https://photon.komoot.io/api/',
  reverse: 'https://photon.komoot.io/reverse',
  walking: 'https://valhalla1.openstreetmap.de/route',
} as const;

export async function fetchMapData(endpoint: keyof typeof endpoints, params: Record<string, string>) {
  const url = new URL(endpoints[endpoint]);
  url.search = new URLSearchParams(params).toString();

  const unavailable = new ApiError(502, 'The map service could not find a result. Try a nearby point.');
  let response: Response;
  try {
    response = await fetch(url, {
      // Workers expose redirects as non-OK responses in manual mode.
      redirect: 'manual',
      signal: AbortSignal.timeout(18_000),
      headers: {
        'User-Agent': `ChatGPTRunningRouteTracker/1.0 (+https://github.com/justinthelaw/chatgpt-running-route-tracker)`,
        'X-Client-Id': CLIENT_ID,
      },
    });
  } catch {
    throw unavailable;
  }
  if (response.status === 429) throw new ApiError(429, 'The map service is busy. Try again shortly.');
  if (!response.ok) throw unavailable;
  return readJson(response, 2_000_000, unavailable, unavailable);
}

export async function cached<T>(key: string, ttl: number, limit: string, load: () => Promise<T>): Promise<T> {
  const database = db();
  const now = Date.now();
  const row = await database.prepare('SELECT data FROM api_cache WHERE key = ? AND expires_at > ?')
    .bind(key, now).first<{ data: string }>();
  if (row) return JSON.parse(row.data) as T;

  const slot = await database.prepare(
    'INSERT INTO api_limits (key,next_at) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET next_at=excluded.next_at WHERE next_at <= ? RETURNING key',
  ).bind(limit, now + 1200, now).first();
  if (!slot) throw new ApiError(429, 'One moment—please try again.');

  const result = await load();
  await database.batch([
    database.prepare('INSERT INTO api_cache (key,data,expires_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data,expires_at=excluded.expires_at')
      .bind(key, JSON.stringify(result), now + ttl),
    database.prepare('DELETE FROM api_cache WHERE key IN (SELECT key FROM api_cache WHERE expires_at < ? LIMIT 50)').bind(now),
  ]);
  return result;
}
