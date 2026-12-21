import bcrypt from 'bcryptjs';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const SALT_ROUNDS = 10;

async function upsertAdmin(client) {
  const passwordHash = await bcrypt.hash(env.adminPassword, SALT_ROUNDS);

  const existing = await client.query('SELECT id FROM users WHERE email = $1', [env.adminEmail]);
  if (existing.rowCount > 0) {
    console.log(`SKIP  Admin account (${env.adminEmail}) already exists.`);
    return existing.rows[0].id;
  }

  const result = await client.query(
    `INSERT INTO users (full_name, email, student_id, password_hash, role)
     VALUES ($1, $2, NULL, $3, 'admin')
     RETURNING id`,
    [env.adminName, env.adminEmail, passwordHash]
  );

  console.log(`DONE  Created admin account: ${env.adminEmail}`);
  return result.rows[0].id;
}

async function seedDemo(client, adminId) {
  const studentPasswordHash = await bcrypt.hash('Student@123', SALT_ROUNDS);

  const demoStudents = [
    { name: 'Aarav Sharma', email: 'aarav@student.edu', studentId: 'CS2026-001' },
    { name: 'Diya Patel', email: 'diya@student.edu', studentId: 'CS2026-002' },
    { name: 'Rohan Verma', email: 'rohan@student.edu', studentId: 'CS2026-003' },
    { name: 'Ananya Iyer', email: 'ananya@student.edu', studentId: 'CS2026-004' },
    { name: 'Kabir Mehta', email: 'kabir@student.edu', studentId: 'CS2026-005' },
  ];

  const userIds = {};
  for (const s of demoStudents) {
    const res = await client.query(
      `INSERT INTO users (full_name, email, student_id, password_hash, role)
       VALUES ($1, $2, $3, $4, 'student')
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      [s.name, s.email, s.studentId, studentPasswordHash]
    );
    userIds[s.studentId] = res.rows[0].id;
  }

  async function findOrCreateGroup(name, description, leaderId) {
    const found = await client.query(
      'SELECT id FROM groups WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))',
      [name]
    );
    if (found.rowCount > 0) return found.rows[0].id;

    const inserted = await client.query(
      `INSERT INTO groups (name, description, leader_id)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [name, description, leaderId]
    );
    return inserted.rows[0].id;
  }

  // Group 1: Team Alpha (Aarav leader, Diya accepted, Rohan pending invite)
  const alphaId = await findOrCreateGroup(
    'Team Alpha',
    'Full-stack web engineering squad',
    userIds['CS2026-001']
  );

  await client.query(
    `INSERT INTO group_members (group_id, user_id, member_role, status, invited_by, responded_at)
     VALUES
       ($1, $2, 'leader', 'accepted', $2, NOW()),
       ($1, $3, 'member', 'accepted', $2, NOW()),
       ($1, $4, 'member', 'pending',  $2, NULL)
     ON CONFLICT (group_id, user_id) DO NOTHING`,
    [alphaId, userIds['CS2026-001'], userIds['CS2026-002'], userIds['CS2026-003']]
  );

  // Group 2: Cloud Builders (Ananya leader, Kabir accepted)
  const cloudId = await findOrCreateGroup(
    'Cloud Builders',
    'Database and DevOps capstone team',
    userIds['CS2026-004']
  );

  await client.query(
    `INSERT INTO group_members (group_id, user_id, member_role, status, invited_by, responded_at)
     VALUES
       ($1, $2, 'leader', 'accepted', $2, NOW()),
       ($1, $3, 'member', 'accepted', $2, NOW())
     ON CONFLICT (group_id, user_id) DO NOTHING`,
    [cloudId, userIds['CS2026-004'], userIds['CS2026-005']]
  );

  // Skip demo assignments if any already exist
  const existingAssignments = await client.query('SELECT COUNT(*)::int AS count FROM assignments');
  if (existingAssignments.rows[0].count > 0) {
    console.log('SKIP  Demo assignments already exist.');
    return;
  }

  const assignment1 = await client.query(
    `INSERT INTO assignments (title, description, due_date, onedrive_link, assign_to_all, created_by)
     VALUES (
       'REST API Architecture Design',
       'Submit your OpenAPI spec, ER diagram, and endpoint documentation PDF to the shared OneDrive folder before the deadline.',
       NOW() + INTERVAL '5 days',
       'https://onedrive.live.com/?id=joineazy-rest-api-design',
       TRUE,
       $1
     ) RETURNING id`,
    [adminId]
  );

  const assignment2 = await client.query(
    `INSERT INTO assignments (title, description, due_date, onedrive_link, assign_to_all, created_by)
     VALUES (
       'PostgreSQL Indexing & Query Lab',
       'Upload your EXPLAIN ANALYZE comparison report showing query execution plans before and after adding composite indexes.',
       NOW() + INTERVAL '10 days',
       'https://onedrive.live.com/?id=joineazy-pg-indexing-lab',
       TRUE,
       $1
     ) RETURNING id`,
    [adminId]
  );

  const assignment3 = await client.query(
    `INSERT INTO assignments (title, description, due_date, onedrive_link, assign_to_all, created_by)
     VALUES (
       'Docker Compose Deployment Audit',
       'Targeted DevOps assignment: upload screenshots of your multi-container health checks and production environment checklist.',
       NOW() + INTERVAL '14 days',
       'https://onedrive.live.com/?id=joineazy-docker-audit',
       FALSE,
       $1
     ) RETURNING id`,
    [adminId]
  );

  // Allocate Assignment 3 specifically to Team Alpha
  await client.query(
    `INSERT INTO assignment_groups (assignment_id, group_id)
     VALUES ($1, $2)
     ON CONFLICT (assignment_id, group_id) DO NOTHING`,
    [assignment3.rows[0].id, alphaId]
  );

  // Team Alpha has confirmed Assignment 1; Cloud Builders has confirmed Assignment 2
  await client.query(
    `INSERT INTO submissions (assignment_id, group_id, confirmed_by, status, step_one_at, confirmed_at, notes)
     VALUES
       ($1, $2, $3, 'confirmed', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour 58 minutes', 'Uploaded PDF and ER diagram'),
       ($4, $5, $6, 'confirmed', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '59 minutes', 'Added EXPLAIN ANALYZE report')
     ON CONFLICT (assignment_id, group_id) DO NOTHING`,
    [
      assignment1.rows[0].id,
      alphaId,
      userIds['CS2026-001'],
      assignment2.rows[0].id,
      cloudId,
      userIds['CS2026-004'],
    ]
  );

  console.log('DONE  Seeded demo students (password: Student@123), 2 groups, 3 assignments, and 2 confirmations.');
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const adminId = await upsertAdmin(client);
    if (env.seedDemoData) {
      await seedDemo(client, adminId);
    } else {
      console.log('SKIP  SEED_DEMO_DATA is not true — seeded admin only.');
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
