import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();

// All user routes require a valid JWT
router.use(authenticate);

/**
 * GET /api/users/search?q=<email-or-student-id>
 * Students use this to find registered classmates before sending a group invite.
 * Returns ONLY non-sensitive student fields (never password_hash).
 */
router.get(
  '/search',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      throw new AppError('Search query must be at least 2 characters.', 400);
    }

    const pattern = `%${q}%`;
    const result = await query(
      `SELECT id, full_name, email, student_id
       FROM users
       WHERE role = 'student'
         AND id <> $1
         AND (email ILIKE $2 OR student_id ILIKE $2 OR full_name ILIKE $2)
       ORDER BY full_name ASC
       LIMIT 10`,
      [req.user.id, pattern]
    );

    res.status(200).json({
      success: true,
      students: result.rows.map((row) => ({
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        studentId: row.student_id,
      })),
    });
  })
);

/**
 * GET /api/users/students
 * Admin-only directory of all registered students with group & confirmation stats.
 */
router.get(
  '/students',
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.student_id,
         u.created_at,
         COUNT(DISTINCT CASE WHEN gm.status = 'accepted' THEN gm.group_id END)::int AS group_count,
         COUNT(DISTINCT CASE WHEN s.status = 'confirmed' THEN s.assignment_id END)::int AS confirmations_count,
         COALESCE(
           STRING_AGG(DISTINCT CASE WHEN gm.status = 'accepted' THEN g.name END, ', '),
           ''
         ) AS group_names
       FROM users u
       LEFT JOIN group_members gm ON gm.user_id = u.id
       LEFT JOIN groups g ON g.id = gm.group_id
       LEFT JOIN submissions s ON s.confirmed_by = u.id
       WHERE u.role = 'student'
       GROUP BY u.id
       ORDER BY u.full_name ASC`
    );

    res.status(200).json({
      success: true,
      students: result.rows.map((row) => ({
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        studentId: row.student_id,
        createdAt: row.created_at,
        groupCount: row.group_count,
        confirmationsCount: row.confirmations_count,
        groupNames: row.group_names ? row.group_names.split(', ') : [],
      })),
    });
  })
);

export default router;
