import { authenticated, body, json, recordId, recordRevision, SMALL_REQUEST_BYTES } from '../../../../lib/api';
import { deleteRoute, setRouteStatus, updateRoute } from '../../../../lib/routes';

export const PUT = authenticated(async (request, user, context) => {
  const id = recordId((await context.params).id, 'route');
  const input = await body(request);
  return json(await updateRoute(id, user, recordRevision(input.revision, 'route'), input));
});

export const PATCH = authenticated(async (request, user, context) => {
  const id = recordId((await context.params).id, 'route');
  const input = await body(request, SMALL_REQUEST_BYTES);
  return json(await setRouteStatus(id, user, recordRevision(input.revision, 'route'), input.status));
});

export const DELETE = authenticated(async (request, _user, context) => {
  const id = recordId((await context.params).id, 'route');
  const input = await body(request, SMALL_REQUEST_BYTES);
  await deleteRoute(id, recordRevision(input.revision, 'route'));
  return json({ deleted: id });
});
