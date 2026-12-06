import { authenticated, body, json, recordId, SMALL_REQUEST_BYTES } from '../../../lib/api';
import { createLandmark, listLandmarks } from '../../../lib/landmarks';

export const GET = authenticated(async () => json({ landmarks: await listLandmarks() }));

export const POST = authenticated(async (request, user) => {
  const input = await body(request, SMALL_REQUEST_BYTES);
  const result = await createLandmark(recordId(input.id, 'landmark'), user, input);
  return json(result.landmark, result.created ? 201 : 200);
});
