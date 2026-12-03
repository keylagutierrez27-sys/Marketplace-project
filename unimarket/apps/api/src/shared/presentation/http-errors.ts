import type { ErrorRequestHandler, RequestHandler } from 'express';

const definitions = {
  bad_request: [400, 'Solicitud mal formada.'],
  unauthorized: [401, 'Sesión ausente o inválida.'],
  forbidden: [403, 'Operación no permitida.'],
  not_found: [404, 'Recurso no encontrado.'],
  conflict: [409, 'La operación entra en conflicto con el estado actual.'],
  validation_failed: [422, 'Revisa los campos indicados.'],
  provider_unavailable: [503, 'Servicio temporalmente no disponible.'],
  internal_error: [500, 'Error interno.'],
} as const;
type ErrorCode = keyof typeof definitions;
const allowedFields = new Set([
  'title', 'description', 'category', 'price_amount', 'condition_description',
  'product_id', 'idempotency_key', 'status', 'direction', 'id', 'body',
  'owner_id', 'image_paths', 'is_available', 'created_at', 'buyer_id', 'seller_id', 'decided_at',
]);

export class HttpFailure extends Error {
  readonly fields: readonly string[];
  constructor(readonly code: ErrorCode, fields: readonly string[] = []) {
    super(definitions[code][1]);
    this.fields = [...new Set(fields.filter(field => allowedFields.has(field)))];
  }
}

// Auth errors are classified only by documented structural facts, never messages.
// Unknown failures/timeouts are not evidence of invalid credentials.
export function authFailure(error: unknown): HttpFailure {
  if (typeof error === 'object' && error !== null) {
    const { status, name, code } = error as { status?: unknown; name?: unknown; code?: unknown };
    const invalidIdentity = ['bad_jwt', 'invalid_jwt', 'session_not_found', 'session_expired'];
    if (name !== 'AuthRetryableFetchError' && (status === 401 ||
      ((status === 400 || status === 403) && typeof code === 'string' && invalidIdentity.includes(code)))) {
      return new HttpFailure('unauthorized');
    }
  }
  return new HttpFailure('provider_unavailable');
}

export const noStore: RequestHandler = (_request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
};

export const notFound: RequestHandler = (_request, _response, next) => {
  next(new HttpFailure('not_found'));
};

export const httpErrors: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) { next(error); return; }
  let failure = error instanceof HttpFailure ? error : new HttpFailure('internal_error');
  if (typeof error === 'object' && error !== null) {
    const safe = error as { safe?: unknown; code?: unknown; fields?: unknown };
    if (safe.safe === true && typeof safe.code === 'string' && Object.hasOwn(definitions, safe.code)) {
      failure = new HttpFailure(safe.code as ErrorCode, Array.isArray(safe.fields) ? safe.fields.filter((v): v is string => typeof v === 'string') : []);
    }
  }
  // Express body-parser parse/size failures; no echo of body, message or stack.
  if (!(error instanceof HttpFailure) && typeof error === 'object' && error !== null) {
    const type = (error as { type?: unknown }).type;
    if (type === 'entity.parse.failed' || type === 'entity.too.large') failure = new HttpFailure('bad_request');
  }
  const [status, message] = definitions[failure.code];
  response.status(status).set('Cache-Control', 'no-store').json({
    error: {
      code: failure.code,
      message,
      ...(failure.fields.length ? { fields: failure.fields } : {}),
    },
  });
};
