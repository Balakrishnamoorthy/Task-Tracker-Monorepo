import { ApiError } from '../utils/ApiError.js';

/**
 * Validate req[source] against a Zod schema and replace it with parsed/sanitized data.
 * @param {import('zod').ZodSchema} schema
 * @param {'body'|'query'|'params'} source
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', details));
    }
    req[source] = result.data;
    return next();
  };
}
