import { pool, query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

function formatAssignment(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dueDate: row.due_date,
    onedriveLink: row.onedrive_link,
    assignToAll: row.assign_to_all,
    createdBy: row.created_by,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isPastDue: new Date(row.due_date).getTime() < Date.now(),
  };
}

async function verifyGroupsExist(client, groupIds) {
  const uniqueIds = [...new Set(groupIds)];
  const res = await client.query('SELECT id FROM groups WHERE id = ANY($1::uuid[])', [uniqueIds]);
  if (res.rowCount !== uniqueIds.length) {
    throw new AppError('One or more selected groups do not exist.', 400);
  }
  return uniqueIds;
}

export async function createAssignment(data, adminId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const inserted = await client.query(
      `INSERT INTO assignments (title, description, due_date, onedrive_link, assign_to_all, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        data.title,
        data.description,
        new Date(data.dueDate).toISOString(),
        data.onedriveLink,
        data.assignToAll,
        adminId,
      ]
    );
    const assignmentId = inserted.rows[0].id;

    if (!data.assignToAll) {
      const validIds = await verifyGroupsExist(client, data.groupIds);
      for (const gid of validIds) {
        await client.query(
          `INSERT INTO assignment_groups (assignment_id, group_id)
           VALUES ($1, $2)
           ON CONFLICT (assignment_id, group_id) DO NOTHING`,
          [assignmentId, gid]
        );
      }
    }

    await client.query('COMMIT');
    return getAssignmentById(assignmentId, { id: adminId, role: 'admin' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function listAssignmentsForUser(user) {
  if (user.role === 'admin') {
    const result = await query(
      `SELECT
         a.*,
         u.full_name AS created_by_name,
         (
           CASE
             WHEN a.assign_to_all THEN (SELECT COUNT(*)::int FROM groups)
             ELSE (SELECT COUNT(*)::int FROM assignment_groups ag WHERE ag.assignment_id = a.id)
           END
         ) AS target_group_count,
         (
           SELECT COUNT(*)::int
           FROM submissions s
           WHERE s.assignment_id = a.id
             AND s.status = 'confirmed'
             AND (
               a.assign_to_all = TRUE
               OR EXISTS (
                 SELECT 1 FROM assignment_groups ag
                 WHERE ag.assignment_id = a.id AND ag.group_id = s.group_id
               )
             )
         ) AS submitted_group_count,
         COALESCE(
           (
             SELECT JSON_AGG(JSON_BUILD_OBJECT('id', g.id, 'name', g.name) ORDER BY g.name)
             FROM assignment_groups ag
             JOIN groups g ON g.id = ag.group_id
             WHERE ag.assignment_id = a.id
           ),
           '[]'::json
         ) AS target_groups
       FROM assignments a
       JOIN users u ON u.id = a.created_by
       ORDER BY a.due_date ASC`
    );

    return result.rows.map((row) => ({
      ...formatAssignment(row),
      targetGroupCount: row.target_group_count,
      submittedGroupCount: row.submitted_group_count,
      pendingGroupCount: Math.max(0, row.target_group_count - row.submitted_group_count),
      completionRate:
        row.target_group_count > 0
          ? Math.round((row.submitted_group_count / row.target_group_count) * 100)
          : 0,
      targetGroups: row.target_groups,
    }));
  }

  // Student: fetch all assignments assigned to ALL students OR to any of student's ACCEPTED groups
  const myGroupsRes = await query(
    `SELECT g.id, g.name, gm.member_role
     FROM group_members gm
     JOIN groups g ON g.id = gm.group_id
     WHERE gm.user_id = $1 AND gm.status = 'accepted'
     ORDER BY g.name ASC`,
    [user.id]
  );
  const myGroups = myGroupsRes.rows;
  const myGroupIds = myGroups.map((g) => g.id);

  const assignmentsRes = await query(
    `SELECT a.*, u.full_name AS created_by_name
     FROM assignments a
     JOIN users u ON u.id = a.created_by
     WHERE a.assign_to_all = TRUE
        OR EXISTS (
          SELECT 1 FROM assignment_groups ag
          WHERE ag.assignment_id = a.id
            AND ag.group_id = ANY($1::uuid[])
        )
     ORDER BY a.due_date ASC`,
    [myGroupIds]
  );

  if (assignmentsRes.rowCount === 0) {
    return [];
  }

  const assignmentIds = assignmentsRes.rows.map((a) => a.id);

  const allocationsRes = await query(
    `SELECT assignment_id, group_id
     FROM assignment_groups
     WHERE assignment_id = ANY($1::uuid[])
       AND group_id = ANY($2::uuid[])`,
    [assignmentIds, myGroupIds]
  );
  const allocationSet = new Set(
    allocationsRes.rows.map((r) => `${r.assignment_id}:${r.group_id}`)
  );

  const submissionsRes = await query(
    `SELECT
       s.assignment_id,
       s.group_id,
       s.status,
       s.step_one_at,
       s.confirmed_at,
       s.reverted_at,
       s.notes,
       u.full_name AS confirmed_by_name
     FROM submissions s
     JOIN users u ON u.id = s.confirmed_by
     WHERE s.assignment_id = ANY($1::uuid[])
       AND s.group_id = ANY($2::uuid[])`,
    [assignmentIds, myGroupIds]
  );
  const submissionMap = new Map(
    submissionsRes.rows.map((r) => [`${r.assignment_id}:${r.group_id}`, r])
  );

  return assignmentsRes.rows.map((row) => {
    const eligibleGroups = myGroups
      .filter((g) => row.assign_to_all || allocationSet.has(`${row.id}:${g.id}`))
      .map((g) => {
        const sub = submissionMap.get(`${row.id}:${g.id}`);
        return {
          groupId: g.id,
          groupName: g.name,
          myRole: g.member_role,
          submissionStatus: sub?.status || 'pending',
          stepOneAt: sub?.step_one_at || null,
          confirmedAt: sub?.status === 'confirmed' ? sub.confirmed_at : null,
          confirmedByName: sub?.status === 'confirmed' ? sub.confirmed_by_name : null,
          revertedAt: sub?.reverted_at || null,
          notes: sub?.notes || null,
        };
      });

    const confirmedGroups = eligibleGroups.filter((g) => g.submissionStatus === 'confirmed').length;
    let overallStatus = 'pending';
    if (eligibleGroups.length === 0) {
      overallStatus = 'no_group';
    } else if (confirmedGroups === eligibleGroups.length) {
      overallStatus = 'confirmed';
    } else if (confirmedGroups > 0) {
      overallStatus = 'partial';
    }

    return {
      ...formatAssignment(row),
      eligibleGroups,
      overallStatus,
    };
  });
}

export async function getAssignmentById(assignmentId, user) {
  const res = await query(
    `SELECT a.*, u.full_name AS created_by_name
     FROM assignments a
     JOIN users u ON u.id = a.created_by
     WHERE a.id = $1`,
    [assignmentId]
  );
  if (res.rowCount === 0) {
    throw new AppError('Assignment not found.', 404);
  }

  const row = res.rows[0];

  if (user.role === 'admin') {
    const groupsRes = await query(
      `SELECT g.id, g.name
       FROM assignment_groups ag
       JOIN groups g ON g.id = ag.group_id
       WHERE ag.assignment_id = $1
       ORDER BY g.name ASC`,
      [assignmentId]
    );
    return {
      ...formatAssignment(row),
      targetGroups: groupsRes.rows,
    };
  }

  // Student eligibility check
  const allForStudent = await listAssignmentsForUser(user);
  const found = allForStudent.find((a) => a.id === assignmentId);
  if (!found) {
    throw new AppError('This assignment is not allocated to your groups.', 403);
  }
  return found;
}

export async function updateAssignment(assignmentId, data, adminId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const currentRes = await client.query('SELECT * FROM assignments WHERE id = $1', [
      assignmentId,
    ]);
    if (currentRes.rowCount === 0) {
      throw new AppError('Assignment not found.', 404);
    }
    const current = currentRes.rows[0];

    const nextTitle = data.title ?? current.title;
    const nextDescription = data.description ?? current.description;
    const nextDueDate = data.dueDate ? new Date(data.dueDate).toISOString() : current.due_date;
    const nextLink = data.onedriveLink ?? current.onedrive_link;
    const nextAssignToAll = data.assignToAll ?? current.assign_to_all;

    await client.query(
      `UPDATE assignments
       SET title = $1, description = $2, due_date = $3, onedrive_link = $4, assign_to_all = $5
       WHERE id = $6`,
      [nextTitle, nextDescription, nextDueDate, nextLink, nextAssignToAll, assignmentId]
    );

    if (nextAssignToAll) {
      await client.query('DELETE FROM assignment_groups WHERE assignment_id = $1', [assignmentId]);
    } else if (data.groupIds !== undefined) {
      const validIds = await verifyGroupsExist(client, data.groupIds);
      await client.query('DELETE FROM assignment_groups WHERE assignment_id = $1', [assignmentId]);
      for (const gid of validIds) {
        await client.query(
          `INSERT INTO assignment_groups (assignment_id, group_id)
           VALUES ($1, $2)`,
          [assignmentId, gid]
        );
      }
    } else if (current.assign_to_all && !nextAssignToAll) {
      throw new AppError('Select at least one group when not assigning to all students.', 400);
    }

    await client.query('COMMIT');
    return getAssignmentById(assignmentId, { id: adminId, role: 'admin' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteAssignment(assignmentId) {
  const deleted = await query('DELETE FROM assignments WHERE id = $1 RETURNING id', [assignmentId]);
  if (deleted.rowCount === 0) {
    throw new AppError('Assignment not found.', 404);
  }
}
