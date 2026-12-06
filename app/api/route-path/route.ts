import { authenticated, json, body, ApiError, SMALL_REQUEST_BYTES } from '../../../lib/api';
import { cached, fetchMapData } from '../../../lib/map-services';
import { validPoint, distance, decodePolyline } from '../../../public/route-core.mjs';

type Point = [number, number];
type WalkingResponse = { trip?: { summary?: { has_ferry?: boolean }; legs?: { shape?: string }[] } };

function isPoint(value: unknown): value is Point {
  return validPoint(value);
}

export const POST = authenticated(async request => {
  const { from, to } = await body(request, SMALL_REQUEST_BYTES);
  if (!isPoint(from) || !isPoint(to)) throw new ApiError(400, 'Choose two points on the map.');
  if (distance(from, to) > 100_000) {
    throw new ApiError(400, 'Add a closer point, within 60 miles, then continue your route.');
  }

  const payload = {
    locations: [from, to].map(([lat, lon]) => ({ lat, lon })),
    costing: 'pedestrian',
    costing_options: { pedestrian: { use_ferry: 0 } },
    units: 'kilometers',
    directions_type: 'none',
  };
  const key = 'walk:' + JSON.stringify([from, to]);
  return json(await cached(key, 7 * 86_400_000, 'routing', async () => {
    const result = await fetchMapData('walking', { json: JSON.stringify(payload) }) as WalkingResponse | null;
    if (result?.trip?.summary?.has_ferry) {
      throw new ApiError(422, 'This connection requires a ferry. Choose a land route instead.');
    }
    const shape = result?.trip?.legs?.[0]?.shape;
    if (!shape) throw new ApiError(422, 'No walking path found. Tap nearer a street or choose Free draw.');

    const noPath = new ApiError(422, 'No nearby walking path. Tap nearer a street or choose Free draw.');
    let coordinates: number[][];
    try {
      coordinates = decodePolyline(shape);
    } catch {
      throw noPath;
    }
    if (coordinates.length < 2 || coordinates.length > 50_000 || !coordinates.every(validPoint) ||
      distance(coordinates[0], from) > 500 || distance(coordinates[coordinates.length - 1], to) > 500) {
      throw noPath;
    }
    return { coordinates, mode: 'walking' };
  }));
});
