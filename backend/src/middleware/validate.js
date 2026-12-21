import { AppError } from '../utils/AppError.js';

/**
 * Validates `req[source]` against a Zod schema and replaces it with
 * parsed, trimmed data so controllers always receive clean inputs.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new AppError('Validation failed. Please check your input.', 400, details));
    }
    req[source] = result.data;
    next();
  };
}
