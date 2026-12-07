import { validPoint } from '../public/route-core.mjs';
import { ApiError } from './api';
import { db } from './site-storage';

const DEFAULT_COLOR = '#161616';

type StoredLandmark = { id: string; data: string; revision: number; deleted_at: number | null };

function landmarkData(input: Record<string, unknown>) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 80) throw new ApiError(400, 'Enter a landmark name, up to 80 characters.');
  if (!validPoint(input.point)) throw new ApiError(400, 'Choose a valid point on the map.');
  const color = input.color === undefined ? DEFAULT_COLOR : input.color;
  if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) {
    throw new ApiError(400, 'Choose a valid landmark color.');
  }
  return { name, point: input.point, color: color.toLowerCase() };
}

function readLandmark(row: StoredLandmark) {
  return { color: DEFAULT_COLOR, ...JSON.parse(row.data), id: row.id, revision: row.revision };
}

export async function listLandmarks() {
  const database = db();
  const { results } = await database.prepare(
    'SELECT id,data,revision FROM landmarks WHERE deleted_at IS NULL ORDER BY updated_at DESC',
  ).all<StoredLandmark>();
  return results.map(readLandmark);
}

export async function createLandmark(id: string, user: string, input: Record<string, unknown>) {
  const database = db();
  const data = JSON.stringify(landmarkData(input));
  const row = await database.prepare(
    'INSERT INTO landmarks (id,data,revision,updated_by,updated_at) VALUES (?,?,1,?,?) ON CONFLICT(id) DO NOTHING RETURNING id,data,revision',
  ).bind(id, data, user, Date.now()).first<StoredLandmark>();
  if (row) return { landmark: readLandmark(row), created: true };

  const prior = await database.prepare('SELECT id,data,revision,deleted_at FROM landmarks WHERE id=?')
    .bind(id).first<StoredLandmark>();
  if (prior?.deleted_at === null && JSON.stringify(landmarkData(JSON.parse(prior.data))) === data) {
    return { landmark: readLandmark(prior), created: false };
  }
  throw new ApiError(409, 'This landmark has changed. Reopen Landmarks to see the latest version.');
}

export async function updateLandmark(id: string, user: string, revision: number, input: Record<string, unknown>) {
  const data = JSON.stringify(landmarkData(input));
  const dataUpdate = input.color === undefined
    ? "json_set(?, '$.color', COALESCE(json_extract(data, '$.color'), '#161616'))"
    : '?';
  const row = await db().prepare(
    `UPDATE landmarks SET data=${dataUpdate},revision=revision+1,updated_by=?,updated_at=? WHERE id=? AND revision=? AND deleted_at IS NULL RETURNING id,data,revision`,
  ).bind(data, user, Date.now(), id, revision).first<StoredLandmark>();
  if (!row) throw new ApiError(409, 'This landmark changed on another device. Reopen Landmarks before editing.');
  return readLandmark(row);
}

export async function deleteLandmark(id: string, user: string, revision: number) {
  const now = Date.now();
  const row = await db().prepare(
    'UPDATE landmarks SET deleted_at=?,revision=revision+1,updated_by=?,updated_at=? WHERE id=? AND revision=? AND deleted_at IS NULL RETURNING id',
  ).bind(now, user, now, id, revision).first();
  if (!row) throw new ApiError(409, 'This landmark changed on another device. Reopen Landmarks before removing it.');
}
