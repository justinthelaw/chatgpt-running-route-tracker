import { authenticated, json, ApiError } from '../../../lib/api';
import { cached, fetchMapData } from '../../../lib/map-services';
import { validPoint } from '../../../public/route-core.mjs';

type Feature = {
  properties?: Record<string, unknown>;
  geometry?: { coordinates?: number[] };
};

function placeLabels(data: unknown) {
  const features = (data as { features?: Feature[] } | null)?.features;
  if (!Array.isArray(features)) throw new ApiError(502, 'Place search is temporarily unavailable.');
  return features.slice(0, 6).flatMap(feature => {
    const coordinates = feature?.geometry?.coordinates;
    if (!Array.isArray(coordinates)) return [];
    const point = [coordinates[1], coordinates[0]];
    if (!validPoint(point)) return [];
    const property = (name: string) => {
      const value = feature.properties?.[name];
      return typeof value === 'string' ? value.slice(0, 160) : '';
    };
    const state = property('state');
    const country = property('country');
    const city = property('city') || property('town') || property('village') ||
      property('county') || state || country;
    const title = property('name') || [property('housenumber'), property('street')].filter(Boolean).join(' ') || city;
    return [{ title, city, country, label: [...new Set([title, city, state, country].filter(Boolean))].join(', '), point }];
  });
}

export const GET = authenticated(async request => {
  const params = new URL(request.url).searchParams;
  const query = params.get('q');
  if (query !== null) {
    const term = query.trim();
    if (term.length < 2 || query.length > 160) throw new ApiError(400, 'Enter a city, park, or address.');
    const result = await cached('search:' + term.toLowerCase(), 86_400_000, 'places', async () => ({
      places: placeLabels(await fetchMapData('search', { limit: '6', q: term })),
    }));
    return json(result);
  }

  const latitude = params.get('lat');
  const longitude = params.get('lon');
  const point = [Number(latitude), Number(longitude)];
  if (!latitude?.trim() || !longitude?.trim() || !validPoint(point)) {
    throw new ApiError(400, 'Invalid location.');
  }
  const [lat, lon] = point.map(value => value.toFixed(2));
  const result = await cached(`city:${lat},${lon}`, 86_400_000, 'places', async () => ({
    places: placeLabels(await fetchMapData('reverse', { lat, lon, limit: '1' })),
  }));
  return json(result);
});
