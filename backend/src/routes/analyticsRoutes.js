import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

/**
 * GET /api/analytics/admin/overview
 * Real-time PostgreSQL analytics for the Professor (Admin) Dashboard.
 */
router.get(
  '/admin/overview',
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const countsRes = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE role = 'student') AS total_students,
        (SELECT COUNT(*)::int FROM groups) AS total_groups,
        (SELECT COUNT(*)::int FROM assignments) AS total_assignments,
        (
          SELECT COUNT(*)::int FROM users u
          WHERE u.role = 'student'
            AND NOT EXISTS (
              SELECT 1 FROM group_members gm
              WHERE gm.user_id = u.id AND gm.status = 'accepted'
            )
        ) AS ungrouped_students
    `);

    const assignmentStatsRes = await query(`
      SELECT
        a.id,
        a.title,
        a.due_date,
        a.assign_to_all,
        CASE
          WHEN a.assign_to_all THEN (SELECT COUNT(*)::int FROM groups)
          ELSE (SELECT COUNT(*)::int FROM assignment_groups ag WHERE ag.assignment_id = a.id)
        END AS expected_groups,
        (
          SELECT COUNT(*)::int FROM submissions s
          WHERE s.assignment_id = a.id
            AND s.status = 'confirmed'
            AND (
              a.assign_to_all = TRUE
              OR EXISTS (
                SELECT 1 FROM assignment_groups ag
                WHERE ag.assignment_id = a.id AND ag.group_id = s.group_id
              )
            )
        ) AS submitted_groups
      FROM assignments a
      ORDER BY a.due_date ASC
    `);

    const groupPerformanceRes = await query(`
      SELECT
        g.id,
        g.name,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'accepted') AS member_count,
        (
          SELECT COUNT(*)::int FROM assignments a
          WHERE a.assign_to_all = TRUE
             OR EXISTS (
               SELECT 1 FROM assignment_groups ag
               WHERE ag.assignment_id = a.id AND ag.group_id = g.id
             )
        ) AS assigned_count,
        (
          SELECT COUNT(*)::int FROM submissions s
          JOIN assignments a ON a.id = s.assignment_id
          WHERE s.group_id = g.id
            AND s.status = 'confirmed'
            AND (
              a.assign_to_all = TRUE
              OR EXISTS (
                SELECT 1 FROM assignment_groups ag
                WHERE ag.assignment_id = a.id AND ag.group_id = g.id
              )
            )
        ) AS submitted_count
      FROM groups g
      ORDER BY g.name ASC
    `);

    const recentRes = await query(`
      SELECT
        s.id,
        s.confirmed_at,
        a.id AS assignment_id,
        a.title AS assignment_title,
        g.id AS group_id,
        g.name AS group_name,
        u.full_name AS confirmed_by_name,
        u.student_id AS confirmed_by_student_id
      FROM submissions s
      JOIN assignments a ON a.id = s.assignment_id
      JOIN groups g ON g.id = s.group_id
      JOIN users u ON u.id = s.confirmed_by
      WHERE s.status = 'confirmed'
      ORDER BY s.confirmed_at DESC
      LIMIT 8
    `);

    const counts = countsRes.rows[0];
    const assignmentStats = assignmentStatsRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      shortTitle: r.title.length > 18 ? `${r.title.slice(0, 18)}…` : r.title,
      dueDate: r.due_date,
      assignToAll: r.assign_to_all,
      expectedGroups: r.expected_groups,
      submittedGroups: r.submitted_groups,
      pendingGroups: Math.max(0, r.expected_groups - r.submitted_groups),
      completionRate:
        r.expected_groups > 0 ? Math.round((r.submitted_groups / r.expected_groups) * 100) : 0,
    }));

    const groupPerformance = groupPerformanceRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      memberCount: r.member_count,
      assignedCount: r.assigned_count,
      submittedCount: r.submitted_count,
      pendingCount: Math.max(0, r.assigned_count - r.submitted_count),
      completionRate:
        r.assigned_count > 0 ? Math.round((r.submitted_count / r.assigned_count) * 100) : 0,
    }));

    const totalExpectedSubmissions = assignmentStats.reduce((sum, a) => sum + a.expected_groups, 0);
    const submittedGroupsCount = assignmentStats.reduce((sum, a) => sum + a.submitted_groups, 0);
    const pendingGroupsCount = Math.max(0, totalExpectedSubmissions - submittedGroupsCount);

    res.status(200).json({
      success: true,
      overview: {
        totalStudents: counts.total_students,
        totalGroups: counts.total_groups,
        totalAssignments: counts.total_assignments,
        ungroupedStudents: counts.ungrouped_students,
        totalExpectedSubmissions,
        submittedGroupsCount,
        pendingGroupsCount,
        overallCompletionRate:
          totalExpectedSubmissions > 0
            ? Math.round((submittedGroupsCount / totalExpectedSubmissions) * 100)
            : 0,
        assignmentStats,
        groupPerformance,
        recentConfirmations: recentRes.rows.map((r) => ({
          id: r.id,
          confirmedAt: r.confirmed_at,
          assignmentId: r.assignment_id,
          assignmentTitle: r.assignment_title,
          groupId: r.group_id,
          groupName: r.group_name,
          confirmedByName: r.confirmed_by_name,
          confirmedByStudentId: r.confirmed_by_student_id,
        })),
      },
    });
  })
);

/**
 * GET /api/analytics/student/overview
 * Real-time summary + per-group visual progress bars for the Student Dashboard.
 */
router.get(
  '/student/overview',
  authorize('student'),
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const invitesRes = await query(
      `SELECT COUNT(*)::int AS count FROM group_members WHERE user_id = $1 AND status = 'pending'`,
      [userId]
    );

    const groupProgressRes = await query(
      `SELECT
         g.id,
         g.name,
         gm.member_role,
         (SELECT COUNT(*)::int FROM group_members m WHERE m.group_id = g.id AND m.status = 'accepted') AS member_count,
         (
           SELECT COUNT(*)::int FROM assignments a
           WHERE a.assign_to_all = TRUE
              OR EXISTS (
                SELECT 1 FROM assignment_groups ag
                WHERE ag.assignment_id = a.id AND ag.group_id = g.id
              )
         ) AS assigned_count,
         (
           SELECT COUNT(*)::int FROM submissions s
           JOIN assignments a ON a.id = s.assignment_id
           WHERE s.group_id = g.id
             AND s.status = 'confirmed'
             AND (
               a.assign_to_all = TRUE
               OR EXISTS (
                 SELECT 1 FROM assignment_groups ag
                 WHERE ag.assignment_id = a.id AND ag.group_id = g.id
               )
             )
         ) AS confirmed_count
       FROM group_members gm
       JOIN groups g ON g.id = gm.group_id
       WHERE gm.user_id = $1 AND gm.status = 'accepted'
       ORDER BY g.name ASC`,
      [userId]
    );

    const upcomingRes = await query(
      `SELECT
         a.id,
         a.title,
         a.due_date,
         a.onedrive_link,
         a.assign_to_all
       FROM assignments a
       WHERE a.due_date >= NOW()
         AND (
           a.assign_to_all = TRUE
           OR EXISTS (
             SELECT 1 FROM assignment_groups ag
             JOIN group_members gm ON gm.group_id = ag.group_id
             WHERE ag.assignment_id = a.id
               AND gm.user_id = $1
               AND gm.status = 'accepted'
           )
         )
       ORDER BY a.due_date ASC
       LIMIT 5`,
      [userId]
    );

    const groupProgress = groupProgressRes.rows.map((r) => ({
      groupId: r.id,
      groupName: r.name,
      myRole: r.member_role,
      memberCount: r.member_count,
      assignedCount: r.assigned_count,
      confirmedCount: r.confirmed_count,
      pendingCount: Math.max(0, r.assigned_count - r.confirmed_count),
      completionRate:
        r.assigned_count > 0 ? Math.round((r.confirmed_count / r.assigned_count) * 100) : 0,
    }));

    const totalAssigned = groupProgress.reduce((sum, g) => sum + g.assignedCount, 0);
    const totalConfirmed = groupProgress.reduce((sum, g) => sum + g.confirmedCount, 0);

    res.status(200).json({
      success: true,
      overview: {
        acceptedGroupCount: groupProgress.length,
        pendingInviteCount: invitesRes.rows[0].count,
        totalAssigned,
        totalConfirmed,
        totalPending: Math.max(0, totalAssigned - totalConfirmed),
        overallCompletionRate:
          totalAssigned > 0 ? Math.round((totalConfirmed / totalAssigned) * 100) : 0,
        groupProgress,
        upcomingAssignments: upcomingRes.rows.map((r) => ({
          id: r.id,
          title: r.title,
          dueDate: r.due_date,
          onedriveLink: r.onedrive_link,
          assignToAll: r.assign_to_all,
        })),
      },
    });
  })
);

export default router;
