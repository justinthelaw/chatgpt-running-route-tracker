import { authenticated, body, json, recordId } from '../../../lib/api';
import { createRoute, listRoutes } from '../../../lib/routes';

export const GET = authenticated(async () => json({ routes: await listRoutes() }));

export const POST = authenticated(async (request, user) => {
  const input = await body(request);
  const result = await createRoute(recordId(input.id, 'route'), user, input);
  return json(result.route, result.created ? 201 : 200);
});
