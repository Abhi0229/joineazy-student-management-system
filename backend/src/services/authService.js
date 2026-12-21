import crypto from 'node:crypto';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { comparePassword, hashPassword, sanitizeUser, signToken } from '../utils/auth.js';
import { AppError } from '../utils/AppError.js';

function verifyInviteCode(providedCode) {
  const expected = Buffer.from(env.professorInviteCode, 'utf8');
  const provided = Buffer.from(String(providedCode || ''), 'utf8');
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}

export async function registerStudent({ fullName, email, studentId, password }) {
  const existingEmail = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingEmail.rowCount > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const existingStudentId = await query(
    'SELECT id FROM users WHERE UPPER(TRIM(student_id)) = UPPER(TRIM($1))',
    [studentId]
  );
  if (existingStudentId.rowCount > 0) {
    throw new AppError('This student ID is already registered.', 409);
  }

  const passwordHash = await hashPassword(password);

  // Role is hardcoded to 'student' — never trust a role sent by the client.
  const result = await query(
    `INSERT INTO users (full_name, email, student_id, password_hash, role)
     VALUES ($1, $2, $3, $4, 'student')
     RETURNING id, full_name, email, student_id, role, created_at`,
    [fullName, email, studentId, passwordHash]
  );

  const user = result.rows[0];
  const token = signToken(user);

  return { token, user: sanitizeUser(user) };
}

export async function registerProfessor({ fullName, email, inviteCode, password }) {
  // Require the server-side faculty access code so students cannot self-escalate to admin.
  if (!verifyInviteCode(inviteCode)) {
    throw new AppError('Invalid faculty access code.', 403);
  }

  const existingEmail = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingEmail.rowCount > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await hashPassword(password);

  // Admins must have student_id = NULL (enforced by DB CHECK constraint).
  const result = await query(
    `INSERT INTO users (full_name, email, student_id, password_hash, role)
     VALUES ($1, $2, NULL, $3, 'admin')
     RETURNING id, full_name, email, student_id, role, created_at`,
    [fullName, email, passwordHash]
  );

  const user = result.rows[0];
  const token = signToken(user);

  return { token, user: sanitizeUser(user) };
}

export async function loginUser({ email, password }) {
  const result = await query(
    `SELECT id, full_name, email, student_id, password_hash, role, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (result.rowCount === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = result.rows[0];
  const passwordMatches = await comparePassword(password, user.password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}
