/**
 * Custom error class for predictable HTTP errors (e.g., 400, 401, 403, 404, 409).
 * Distinguishes known application errors from unexpected crashes (500).
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
