import { pool, query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export const MAX_GROUP_SIZE = 6;

function formatGroup(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    leaderId: row.leader_id,
    leaderName: row.leader_name,
    leaderEmail: row.leader_email,
    acceptedCount: Number(row.accepted_count ?? 0),
    pendingCount: Number(row.pending_count ?? 0),
    assignedCount: Number(row.assigned_count ?? 0),
    confirmedCount: Number(row.confirmed_count ?? 0),
    myRole: row.my_role || null,
    myStatus: row.my_status || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createGroup({ name, description, leaderId }) {
  const existing = await query(
    'SELECT id FROM groups WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))',
    [name]
  );
  if (existing.rowCount > 0) {
    throw new AppError('A group with this name already exists.', 409);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const groupRes = await client.query(
      `INSERT INTO groups (name, description, leader_id)
       VALUES ($1, $2, $3)
       RETURNING id, name, description, leader_id, created_at, updated_at`,
      [name, description || null, leaderId]
    );
    const group = groupRes.rows[0];

    await client.query(
      `INSERT INTO group_members (group_id, user_id, member_role, status, invited_by, responded_at)
       VALUES ($1, $2, 'leader', 'accepted', $2, NOW())`,
      [group.id, leaderId]
    );

    await client.query('COMMIT');
    return getGroupById(group.id, { id: leaderId, role: 'student' });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function listGroupsForUser(user) {
  if (user.role === 'admin') {
    const result = await query(
      `SELECT
         g.*,
         u.full_name AS leader_name,
         u.email AS leader_email,
         COUNT(DISTINCT CASE WHEN gm.status = 'accepted' THEN gm.user_id END)::int AS accepted_count,
         COUNT(DISTINCT CASE WHEN gm.status = 'pending' THEN gm.user_id END)::int AS pending_count,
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
       FROM groups g
       JOIN users u ON u.id = g.leader_id
       LEFT JOIN group_members gm ON gm.group_id = g.id
       GROUP BY g.id, u.full_name, u.email
       ORDER BY g.created_at DESC`
    );
    return result.rows.map(formatGroup);
  }

  // Student sees all groups where they are accepted OR have a pending invite
  const result = await query(
    `SELECT
       g.*,
       u.full_name AS leader_name,
       u.email AS leader_email,
       my_gm.member_role AS my_role,
       my_gm.status AS my_status,
       COUNT(DISTINCT CASE WHEN all_gm.status = 'accepted' THEN all_gm.user_id END)::int AS accepted_count,
       COUNT(DISTINCT CASE WHEN all_gm.status = 'pending' THEN all_gm.user_id END)::int AS pending_count,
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
     FROM group_members my_gm
     JOIN groups g ON g.id = my_gm.group_id
     JOIN users u ON u.id = g.leader_id
     LEFT JOIN group_members all_gm ON all_gm.group_id = g.id
     WHERE my_gm.user_id = $1
       AND my_gm.status IN ('accepted', 'pending')
     GROUP BY g.id, u.full_name, u.email, my_gm.member_role, my_gm.status
     ORDER BY (my_gm.status = 'pending') DESC, g.created_at DESC`,
    [user.id]
  );

  return result.rows.map(formatGroup);
}

export async function listPendingInvitations(userId) {
  const result = await query(
    `SELECT
       gm.id AS membership_id,
       gm.group_id,
       gm.created_at AS invited_at,
       g.name AS group_name,
       g.description AS group_description,
       leader.full_name AS leader_name,
       leader.email AS leader_email,
       leader.student_id AS leader_student_id,
       (SELECT COUNT(*)::int FROM group_members m WHERE m.group_id = g.id AND m.status = 'accepted') AS member_count
     FROM group_members gm
     JOIN groups g ON g.id = gm.group_id
     JOIN users leader ON leader.id = g.leader_id
     WHERE gm.user_id = $1 AND gm.status = 'pending'
     ORDER BY gm.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    membershipId: row.membership_id,
    groupId: row.group_id,
    groupName: row.group_name,
    groupDescription: row.group_description,
    leaderName: row.leader_name,
    leaderEmail: row.leader_email,
    leaderStudentId: row.leader_student_id,
    memberCount: row.member_count,
    invitedAt: row.invited_at,
  }));
}

export async function getGroupById(groupId, user) {
  const groupRes = await query(
    `SELECT
       g.*,
       u.full_name AS leader_name,
       u.email AS leader_email
     FROM groups g
     JOIN users u ON u.id = g.leader_id
     WHERE g.id = $1`,
    [groupId]
  );

  if (groupRes.rowCount === 0) {
    throw new AppError('Group not found.', 404);
  }

  const membersRes = await query(
    `SELECT
       gm.user_id,
       gm.member_role,
       gm.status,
       gm.responded_at,
       gm.created_at AS invited_at,
       u.full_name,
       u.email,
       u.student_id
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1
     ORDER BY (gm.member_role = 'leader') DESC, (gm.status = 'accepted') DESC, gm.created_at ASC`,
    [groupId]
  );

  const myMembership = membersRes.rows.find((m) => m.user_id === user.id);
  if (
    user.role !== 'admin' &&
    (!myMembership || !['accepted', 'pending'].includes(myMembership.status))
  ) {
    throw new AppError('You do not have access to view this group.', 403);
  }

  const progressRes = await query(
    `SELECT
       (
         SELECT COUNT(*)::int FROM assignments a
         WHERE a.assign_to_all = TRUE
            OR EXISTS (
              SELECT 1 FROM assignment_groups ag
              WHERE ag.assignment_id = a.id AND ag.group_id = $1
            )
       ) AS assigned_count,
       (
         SELECT COUNT(*)::int FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.group_id = $1
           AND s.status = 'confirmed'
           AND (
             a.assign_to_all = TRUE
             OR EXISTS (
               SELECT 1 FROM assignment_groups ag
               WHERE ag.assignment_id = a.id AND ag.group_id = $1
             )
           )
       ) AS confirmed_count`,
    [groupId]
  );

  const acceptedCount = membersRes.rows.filter((m) => m.status === 'accepted').length;
  const pendingCount = membersRes.rows.filter((m) => m.status === 'pending').length;

  return {
    ...formatGroup({
      ...groupRes.rows[0],
      accepted_count: acceptedCount,
      pending_count: pendingCount,
      assigned_count: progressRes.rows[0].assigned_count,
      confirmed_count: progressRes.rows[0].confirmed_count,
      my_role: myMembership?.member_role || null,
      my_status: myMembership?.status || null,
    }),
    members: membersRes.rows.map((m) => ({
      userId: m.user_id,
      fullName: m.full_name,
      email: m.email,
      studentId: m.student_id,
      memberRole: m.member_role,
      status: m.status,
      invitedAt: m.invited_at,
      respondedAt: m.responded_at,
    })),
  };
}

export async function updateGroup(groupId, userId, { name, description }) {
  const groupRes = await query('SELECT id, leader_id, name, description FROM groups WHERE id = $1', [
    groupId,
  ]);
  if (groupRes.rowCount === 0) {
    throw new AppError('Group not found.', 404);
  }
  const group = groupRes.rows[0];
  if (group.leader_id !== userId) {
    throw new AppError('Only the group leader can update group details.', 403);
  }

  const nextName = name !== undefined ? name : group.name;
  const nextDescription = description !== undefined ? description : group.description;

  if (name !== undefined && name.toLowerCase().trim() !== group.name.toLowerCase().trim()) {
    const dup = await query(
      'SELECT id FROM groups WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) AND id <> $2',
      [nextName, groupId]
    );
    if (dup.rowCount > 0) {
      throw new AppError('Another group already uses this name.', 409);
    }
  }

  await query('UPDATE groups SET name = $1, description = $2 WHERE id = $3', [
    nextName,
    nextDescription || null,
    groupId,
  ]);

  return getGroupById(groupId, { id: userId, role: 'student' });
}

export async function deleteGroup(groupId, userId) {
  const groupRes = await query('SELECT id, leader_id FROM groups WHERE id = $1', [groupId]);
  if (groupRes.rowCount === 0) {
    throw new AppError('Group not found.', 404);
  }
  if (groupRes.rows[0].leader_id !== userId) {
    throw new AppError('Only the group leader can delete this group.', 403);
  }
  await query('DELETE FROM groups WHERE id = $1', [groupId]);
}

export async function inviteMember(groupId, leaderId, identifier) {
  const groupRes = await query('SELECT id, leader_id, name FROM groups WHERE id = $1', [groupId]);
  if (groupRes.rowCount === 0) {
    throw new AppError('Group not found.', 404);
  }
  if (groupRes.rows[0].leader_id !== leaderId) {
    throw new AppError('Only the group leader can invite members.', 403);
  }

  // Enforce max group size counting accepted + pending invites
  const countRes = await query(
    `SELECT COUNT(*)::int AS active_count
     FROM group_members
     WHERE group_id = $1 AND status IN ('accepted', 'pending')`,
    [groupId]
  );
  if (countRes.rows[0].active_count >= MAX_GROUP_SIZE) {
    throw new AppError(`A group can have at most ${MAX_GROUP_SIZE} members (including pending invites).`, 400);
  }

  // Look up target student by email OR student_id (case-insensitive)
  const studentRes = await query(
    `SELECT id, full_name, email, student_id, role
     FROM users
     WHERE LOWER(email) = LOWER($1) OR UPPER(TRIM(student_id)) = UPPER(TRIM($1))`,
    [identifier]
  );

  if (studentRes.rowCount === 0) {
    throw new AppError('No registered student found with that email or student ID.', 404);
  }

  const target = studentRes.rows[0];
  if (target.role !== 'student') {
    throw new AppError('Only student accounts can be added to groups.', 400);
  }
  if (target.id === leaderId) {
    throw new AppError('You are already the leader of this group.', 400);
  }

  const existingMember = await query(
    'SELECT id, status FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, target.id]
  );

  if (existingMember.rowCount > 0) {
    const currentStatus = existingMember.rows[0].status;
    if (currentStatus === 'accepted') {
      throw new AppError('This student is already a member of the group.', 409);
    }
    if (currentStatus === 'pending') {
      throw new AppError('An invitation is already pending for this student.', 409);
    }

    // Previously declined -> allow re-inviting cleanly
    await query(
      `UPDATE group_members
       SET status = 'pending', invited_by = $1, responded_at = NULL, created_at = NOW()
       WHERE id = $2`,
      [leaderId, existingMember.rows[0].id]
    );
  } else {
    await query(
      `INSERT INTO group_members (group_id, user_id, member_role, status, invited_by)
       VALUES ($1, $2, 'member', 'pending', $3)`,
      [groupId, target.id, leaderId]
    );
  }

  return getGroupById(groupId, { id: leaderId, role: 'student' });
}

export async function respondToInvite(groupId, userId, status) {
  const existing = await query(
    'SELECT id, status, member_role FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId]
  );
  if (existing.rowCount === 0) {
    throw new AppError('Invitation not found for this group.', 404);
  }
  if (existing.rows[0].status !== 'pending') {
    throw new AppError(`This invitation has already been ${existing.rows[0].status}.`, 400);
  }

  await query(
    `UPDATE group_members
     SET status = $1, responded_at = NOW()
     WHERE id = $2`,
    [status, existing.rows[0].id]
  );

  return { groupId, status };
}

export async function removeMember(groupId, targetUserId, requesterId) {
  const groupRes = await query('SELECT id, leader_id FROM groups WHERE id = $1', [groupId]);
  if (groupRes.rowCount === 0) {
    throw new AppError('Group not found.', 404);
  }
  const group = groupRes.rows[0];
  const isLeader = group.leader_id === requesterId;
  const isSelf = targetUserId === requesterId;

  if (!isLeader && !isSelf) {
    throw new AppError('Only the group leader can remove other members.', 403);
  }
  if (targetUserId === group.leader_id) {
    throw new AppError('The group leader cannot leave. Delete the group instead.', 400);
  }

  const deleted = await query(
    'DELETE FROM group_members WHERE group_id = $1 AND user_id = $2 RETURNING id',
    [groupId, targetUserId]
  );
  if (deleted.rowCount === 0) {
    throw new AppError('Member not found in this group.', 404);
  }
}
