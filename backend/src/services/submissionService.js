import { pool, query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

async function verifyStudentCanActForGroupAndAssignment(client, userId, groupId, assignmentId) {
  const memberRes = await client.query(
    `SELECT status FROM group_members WHERE group_id = $1 AND user_id = $2`,
    [groupId, userId]
  );
  if (memberRes.rowCount === 0 || memberRes.rows[0].status !== 'accepted') {
    throw new AppError('Only accepted members of this group can update its submission.', 403);
  }

  const assignmentRes = await client.query(
    `SELECT id, title, due_date, assign_to_all
     FROM assignments
     WHERE id = $1`,
    [assignmentId]
  );
  if (assignmentRes.rowCount === 0) {
    throw new AppError('Assignment not found.', 404);
  }
  const assignment = assignmentRes.rows[0];

  if (!assignment.assign_to_all) {
    const allocRes = await client.query(
      `SELECT id FROM assignment_groups WHERE assignment_id = $1 AND group_id = $2`,
      [assignmentId, groupId]
    );
    if (allocRes.rowCount === 0) {
      throw new AppError('This assignment is not assigned to the selected group.', 403);
    }
  }

  return assignment;
}

export async function confirmSubmission({ assignmentId, groupId, notes }, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await verifyStudentCanActForGroupAndAssignment(client, userId, groupId, assignmentId);

    const existing = await client.query(
      `SELECT id, status FROM submissions WHERE assignment_id = $1 AND group_id = $2`,
      [assignmentId, groupId]
    );
    if (existing.rowCount > 0 && existing.rows[0].status === 'confirmed') {
      throw new AppError('Submission has already been confirmed for this group.', 409);
    }

    // Upsert handles both first-time confirmation AND re-confirmation after a revert
    const saved = await client.query(
      `INSERT INTO submissions (assignment_id, group_id, confirmed_by, status, step_one_at, confirmed_at, reverted_at, notes)
       VALUES ($1, $2, $3, 'confirmed', NOW(), NOW(), NULL, $4)
       ON CONFLICT (assignment_id, group_id)
       DO UPDATE SET
         confirmed_by = EXCLUDED.confirmed_by,
         status       = 'confirmed',
         step_one_at  = NOW(),
         confirmed_at = NOW(),
         reverted_at  = NULL,
         notes        = EXCLUDED.notes
       RETURNING id, assignment_id, group_id, confirmed_by, status, step_one_at, confirmed_at, reverted_at, notes`,
      [assignmentId, groupId, userId, notes || null]
    );

    await client.query('COMMIT');
    const row = saved.rows[0];
    return {
      id: row.id,
      assignmentId: row.assignment_id,
      groupId: row.group_id,
      confirmedBy: row.confirmed_by,
      status: row.status,
      stepOneAt: row.step_one_at,
      confirmedAt: row.confirmed_at,
      revertedAt: row.reverted_at,
      notes: row.notes,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function revertSubmission({ assignmentId, groupId }, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const assignment = await verifyStudentCanActForGroupAndAssignment(
      client,
      userId,
      groupId,
      assignmentId
    );

    if (new Date(assignment.due_date).getTime() < Date.now()) {
      throw new AppError(
        'Cannot revert submission confirmation after the assignment due date has passed.',
        400
      );
    }

    const updated = await client.query(
      `UPDATE submissions
       SET status = 'reverted', reverted_at = NOW()
       WHERE assignment_id = $1 AND group_id = $2 AND status = 'confirmed'
       RETURNING id, assignment_id, group_id, status, reverted_at`,
      [assignmentId, groupId]
    );

    if (updated.rowCount === 0) {
      throw new AppError('No confirmed submission found to revert.', 404);
    }

    await client.query('COMMIT');
    return updated.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getSubmissionsForAssignment(assignmentId) {
  const assignmentRes = await query(
    `SELECT id, title, due_date, assign_to_all, onedrive_link
     FROM assignments
     WHERE id = $1`,
    [assignmentId]
  );
  if (assignmentRes.rowCount === 0) {
    throw new AppError('Assignment not found.', 404);
  }
  const assignment = assignmentRes.rows[0];

  // Group-wise status (every target group, whether confirmed, reverted, or pending)
  const groupWiseRes = await query(
    `SELECT
       g.id AS group_id,
       g.name AS group_name,
       leader.full_name AS leader_name,
       (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id AND gm.status = 'accepted') AS member_count,
       COALESCE(s.status, 'pending') AS status,
       s.step_one_at,
       s.confirmed_at,
       s.reverted_at,
       s.notes,
       confirmer.full_name AS confirmed_by_name,
       confirmer.email AS confirmed_by_email,
       confirmer.student_id AS confirmed_by_student_id
     FROM groups g
     JOIN users leader ON leader.id = g.leader_id
     LEFT JOIN submissions s ON s.group_id = g.id AND s.assignment_id = $1
     LEFT JOIN users confirmer ON confirmer.id = s.confirmed_by
     WHERE $2 = TRUE
        OR EXISTS (
          SELECT 1 FROM assignment_groups ag
          WHERE ag.assignment_id = $1 AND ag.group_id = g.id
        )
     ORDER BY (COALESCE(s.status, 'pending') = 'confirmed') DESC, g.name ASC`,
    [assignmentId, assignment.assign_to_all]
  );

  // Student-wise status (every student in target groups, plus ungrouped students if assign_to_all)
  const studentWiseRes = await query(
    `SELECT
       u.id AS student_uuid,
       u.full_name,
       u.email,
       u.student_id,
       g.id AS group_id,
       g.name AS group_name,
       gm.member_role,
       CASE
         WHEN g.id IS NULL THEN 'no_group'
         ELSE COALESCE(s.status, 'pending')
       END AS status,
       s.confirmed_at,
       (s.confirmed_by = u.id) AS is_confirmer
     FROM users u
     LEFT JOIN group_members gm ON gm.user_id = u.id AND gm.status = 'accepted'
     LEFT JOIN groups g ON g.id = gm.group_id
     LEFT JOIN submissions s ON s.group_id = g.id AND s.assignment_id = $1
     WHERE u.role = 'student'
       AND (
         ($2 = TRUE)
         OR EXISTS (
           SELECT 1 FROM assignment_groups ag
           WHERE ag.assignment_id = $1 AND ag.group_id = g.id
         )
       )
     ORDER BY u.full_name ASC, g.name ASC NULLS LAST`,
    [assignmentId, assignment.assign_to_all]
  );

  const groups = groupWiseRes.rows.map((r) => ({
    groupId: r.group_id,
    groupName: r.group_name,
    leaderName: r.leader_name,
    memberCount: r.member_count,
    status: r.status,
    stepOneAt: r.step_one_at,
    confirmedAt: r.status === 'confirmed' ? r.confirmed_at : null,
    revertedAt: r.reverted_at,
    notes: r.notes,
    confirmedByName: r.status === 'confirmed' ? r.confirmed_by_name : null,
    confirmedByEmail: r.status === 'confirmed' ? r.confirmed_by_email : null,
    confirmedByStudentId: r.status === 'confirmed' ? r.confirmed_by_student_id : null,
  }));

  const students = studentWiseRes.rows.map((r) => ({
    userId: r.student_uuid,
    fullName: r.full_name,
    email: r.email,
    studentId: r.student_id,
    groupId: r.group_id,
    groupName: r.group_name,
    memberRole: r.member_role,
    status: r.status,
    confirmedAt: r.status === 'confirmed' ? r.confirmed_at : null,
    isConfirmer: Boolean(r.is_confirmer),
  }));

  const confirmedCount = groups.filter((g) => g.status === 'confirmed').length;

  return {
    assignment: {
      id: assignment.id,
      title: assignment.title,
      dueDate: assignment.due_date,
      assignToAll: assignment.assign_to_all,
      onedriveLink: assignment.onedrive_link,
    },
    summary: {
      totalTargetGroups: groups.length,
      confirmedGroups: confirmedCount,
      pendingGroups: groups.length - confirmedCount,
      completionRate: groups.length > 0 ? Math.round((confirmedCount / groups.length) * 100) : 0,
    },
    groups,
    students,
  };
}

export async function getMySubmissions(userId) {
  const result = await query(
    `SELECT
       s.id,
       s.assignment_id,
       a.title AS assignment_title,
       a.due_date,
       g.id AS group_id,
       g.name AS group_name,
       s.status,
       s.confirmed_at,
       s.reverted_at,
       s.notes,
       u.full_name AS confirmed_by_name
     FROM submissions s
     JOIN group_members gm ON gm.group_id = s.group_id AND gm.user_id = $1 AND gm.status = 'accepted'
     JOIN assignments a ON a.id = s.assignment_id
     JOIN groups g ON g.id = s.group_id
     JOIN users u ON u.id = s.confirmed_by
     ORDER BY s.updated_at DESC`,
    [userId]
  );

  return result.rows.map((r) => ({
    id: r.id,
    assignmentId: r.assignment_id,
    assignmentTitle: r.assignment_title,
    dueDate: r.due_date,
    groupId: r.group_id,
    groupName: r.group_name,
    status: r.status,
    confirmedAt: r.confirmed_at,
    revertedAt: r.reverted_at,
    notes: r.notes,
    confirmedByName: r.confirmed_by_name,
  }));
}
