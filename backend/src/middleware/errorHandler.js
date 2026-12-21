import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Returns 404 for unknown API routes.
 */
export function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Centralized Express error-handling middleware.
 * Maps PostgreSQL error codes and Zod errors to clean HTTP responses
 * without leaking stack traces or sensitive SQL details to clients.
 */
export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Handle malformed JSON request bodies
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // Map common PostgreSQL constraint error codes cleanly
  if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with this value already exists.';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced resource does not exist or cannot be removed.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier format.';
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Input violates database validation rules.';
  }

  // Log unexpected server errors for debugging
  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
    if (env.nodeEnv === 'production') {
      message = 'Internal server error';
      details = null;
    }
  }

  const payload = {
    success: false,
    message,
  };

  if (details) {
    payload.details = details;
  }

  res.status(statusCode).json(payload);
}
