import { query } from '../config/db.js';
import { verifyToken } from '../utils/auth.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the Bearer JWT and loads the current user from PostgreSQL.
 * Attaches safe user info to `req.user`.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please log in again.', 401);
    }
    throw new AppError('Invalid authentication token.', 401);
  }

  const result = await query(
    `SELECT id, full_name, email, student_id, role, created_at
     FROM users
     WHERE id = $1`,
    [payload.sub]
  );

  if (result.rowCount === 0) {
    throw new AppError('Account no longer exists.', 401);
  }

  req.user = result.rows[0];
  next();
});

/**
 * Role-based authorization middleware factory.
 * Example: authorize('admin') or authorize('student')
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
}
