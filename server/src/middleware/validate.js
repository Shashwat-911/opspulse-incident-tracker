import { AppError } from '../utils/AppError.js';

/**
 * Validates req[source] against a Zod schema and attaches normalized output to req.validated[source].
 */
export function validateRequest(schema, source = 'body') {
  return function validateMiddleware(req, res, next) {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));

      return next(
        new AppError(400, 'VALIDATION_ERROR', 'Request validation failed.', details)
      );
    }

    req.validated = req.validated || {};
    req.validated[source] = result.data;
    return next();
  };
}
