export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const MAX_ROUTE_BYTES = 1_500_000;
export const SMALL_REQUEST_BYTES = 4096;

function identity(request: Request) {
  // Sites dispatch supplies the signed-in identity and enforces the site's audience.
  const id = request.headers.get('oai-authenticated-user-id');
  if (!id) throw new ApiError(401, 'Sign in to view and save your shared routes.');

  const origin = request.headers.get('origin');
  if (request.method !== 'GET' && (
    request.headers.get('sec-fetch-site') === 'cross-site' ||
    (origin && origin !== new URL(request.url).origin)
  )) {
    throw new ApiError(403, 'Open this page directly to make changes.');
  }
  return id;
}

export async function readJson(
  message: Request | Response,
  byteLimit: number,
  tooLarge: ApiError,
  malformed: ApiError,
): Promise<unknown> {
  if (Number(message.headers.get('content-length')) > byteLimit) throw tooLarge;
  if (!message.body) throw malformed;
  const reader = message.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const chunks: string[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > byteLimit) throw tooLarge;
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return JSON.parse(chunks.join(''));
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error === tooLarge ? tooLarge : malformed;
  } finally {
    reader.releaseLock();
  }
}

export async function body(request: Request, byteLimit = MAX_ROUTE_BYTES): Promise<Record<string, unknown>> {
  const mediaType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') throw new ApiError(415, 'Expected JSON.');

  const malformed = new ApiError(400, 'Invalid request.');
  const value = await readJson(request, byteLimit, new ApiError(413, 'Request is too large.'), malformed);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw malformed;
  return value as Record<string, unknown>;
}

export function recordId(value: unknown, kind: 'route' | 'landmark') {
  if (typeof value !== 'string' || !/^[a-z0-9-]{10,50}$/i.test(value)) {
    throw new ApiError(400, `Invalid ${kind} ID.`);
  }
  return value;
}

export function recordRevision(value: unknown, kind: 'route' | 'landmark') {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new ApiError(400, `Missing ${kind} version.`);
  }
  return value;
}

export function json(data: unknown, status = 200) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  return Response.json(data, { status, headers: status === 429 ? { ...headers, 'Retry-After': '2' } : headers });
}

type RouteContext = { params: Promise<{ id: string }> };

export function authenticated(
  handler: (request: Request, user: string, context: RouteContext) => Promise<Response>,
) {
  return async (request: Request, context: RouteContext) => {
    try {
      return await handler(request, identity(request), context);
    } catch (error) {
      if (error instanceof ApiError) return json({ error: error.message }, error.status);
      console.error('Site request failed', { method: request.method, path: new URL(request.url).pathname });
      return json({ error: 'The service could not complete this request. Please try again.' }, 503);
    }
  };
}
