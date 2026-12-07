import { authenticated, body, json, recordId, recordRevision, SMALL_REQUEST_BYTES } from '../../../../lib/api';
import { deleteLandmark, updateLandmark } from '../../../../lib/landmarks';

export const PUT = authenticated(async (request, user, context) => {
  const id = recordId((await context.params).id, 'landmark');
  const input = await body(request, SMALL_REQUEST_BYTES);
  return json(await updateLandmark(id, user, recordRevision(input.revision, 'landmark'), input));
});

export const DELETE = authenticated(async (request, user, context) => {
  const id = recordId((await context.params).id, 'landmark');
  const input = await body(request, SMALL_REQUEST_BYTES);
  await deleteLandmark(id, user, recordRevision(input.revision, 'landmark'));
  return json({ deleted: id });
});
