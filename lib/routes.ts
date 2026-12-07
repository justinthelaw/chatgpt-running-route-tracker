import { ApiError } from './api';
import { db } from './site-storage';
import { validateRoute } from '../public/route-core.mjs';

type StoredRoute = {
  id: string;
  data: string;
  revision: number;
  created_at: number;
  updated_at: number;
};

function readRoute(row: StoredRoute) {
  return {
    status: 'to_run',
    ...JSON.parse(row.data),
    id: row.id,
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function routeData(input: Record<string, unknown>) {
  const result = validateRoute(input);
  if (!result.ok) throw new ApiError(400, result.error || 'Invalid route.');
  return result.value;
}

export async function listRoutes() {
  const { results } = await db().prepare(
    'SELECT id,data,revision,created_at,updated_at FROM routes WHERE deleted_at IS NULL ORDER BY updated_at DESC',
  ).all<StoredRoute>();
  return results.map(readRoute);
}

export async function createRoute(id: string, user: string, input: Record<string, unknown>) {
  const database = db();
  const data = JSON.stringify(routeData(input));
  const now = Date.now();
  const row = await database.prepare(
    'INSERT INTO routes (id,data,created_by,updated_by,revision,created_at,updated_at) VALUES (?,?,?,?,1,?,?) ON CONFLICT(id) DO NOTHING RETURNING id,data,revision,created_at,updated_at',
  ).bind(id, data, user, user, now, now).first<StoredRoute>();
  if (row) return { route: readRoute(row), created: true };

  // Client-generated IDs make a retry safe after a dropped response.
  const prior = await database.prepare('SELECT id,data,revision,created_at,updated_at FROM routes WHERE id=? AND deleted_at IS NULL')
    .bind(id).first<StoredRoute>();
  if (prior && JSON.stringify(routeData(JSON.parse(prior.data))) === data) {
    return { route: readRoute(prior), created: false };
  }
  throw new ApiError(409, 'This route already exists or was deleted. Refresh your routes or save a copy.');
}

export async function updateRoute(id: string, user: string, revision: number, input: Record<string, unknown>) {
  const data = JSON.stringify(routeData(input));
  // Older tabs omit status. Preserve it in the same revision-checked write.
  const dataUpdate = input.status === undefined
    ? "json_set(?, '$.status', COALESCE(json_extract(data, '$.status'), 'to_run'))"
    : '?';
  const row = await db().prepare(
    `UPDATE routes SET data=${dataUpdate},updated_by=?,revision=revision+1,updated_at=? WHERE id=? AND revision=? AND deleted_at IS NULL RETURNING id,data,revision,created_at,updated_at`,
  ).bind(data, user, Date.now(), id, revision).first<StoredRoute>();
  if (!row) throw new ApiError(409, 'This route changed on another device. Your draft is kept; reload the saved route or save a copy.');
  return readRoute(row);
}

export async function setRouteStatus(id: string, user: string, revision: number, status: unknown) {
  if (status !== 'to_run' && status !== 'ran') throw new ApiError(400, 'Choose Ran or To Run.');
  const row = await db().prepare(
    "UPDATE routes SET data=json_set(data,'$.status',?),updated_by=?,revision=revision+1,updated_at=? WHERE id=? AND revision=? AND deleted_at IS NULL RETURNING id,data,revision,created_at,updated_at",
  ).bind(status, user, Date.now(), id, revision).first<StoredRoute>();
  if (!row) throw new ApiError(409, 'This route changed on another device. Its latest status will reload; try again.');
  return readRoute(row);
}

export async function deleteRoute(id: string, revision: number) {
  // Reserve the ID against delayed POST retries without keeping the deleted route or its authors.
  const row = await db().prepare(
    "UPDATE routes SET deleted_at=?,data='{}',created_by='',updated_by='',created_at=0,updated_at=0,revision=revision+1 WHERE id=? AND revision=? AND deleted_at IS NULL RETURNING id",
  ).bind(Date.now(), id, revision).first();
  if (!row) throw new ApiError(409, 'This route changed on another device. Refresh before deleting.');
}
