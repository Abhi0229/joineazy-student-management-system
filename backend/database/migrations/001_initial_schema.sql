-- ============================================================================
-- Joineazy Student, Group & Assignment Management System
-- Migration: 001_initial_schema.sql
-- Purpose:   Creates core relational tables, constraints, indexes, and triggers
--            for PostgreSQL 13+ (uses built-in gen_random_uuid()).
-- ============================================================================

BEGIN;

-- Automatically keep updated_at current whenever a row is modified.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. USERS (Students and Admins/Professors)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     VARCHAR(120) NOT NULL CHECK (LENGTH(TRIM(full_name)) >= 2),
    email         VARCHAR(255) NOT NULL UNIQUE CHECK (email = LOWER(TRIM(email))),
    student_id    VARCHAR(50) UNIQUE CHECK (student_id IS NULL OR LENGTH(TRIM(student_id)) >= 2),
    password_hash TEXT NOT NULL,
    role          VARCHAR(20) NOT NULL CHECK (role IN ('student', 'admin')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Students must have a student_id; admins must not.
    CONSTRAINT chk_users_student_id_by_role CHECK (
        (role = 'student' AND student_id IS NOT NULL)
        OR
        (role = 'admin' AND student_id IS NULL)
    )
);

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. GROUPS (Student Teams)
-- ----------------------------------------------------------------------------
CREATE TABLE groups (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(120) NOT NULL CHECK (LENGTH(TRIM(name)) >= 2),
    description TEXT,
    leader_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate group names ignoring case and extra spaces (e.g., "Team A" vs "team a").
CREATE UNIQUE INDEX uq_groups_name_ci ON groups (LOWER(TRIM(name)));
CREATE INDEX idx_groups_leader_id ON groups (leader_id);

CREATE TRIGGER trg_groups_updated_at
    BEFORE UPDATE ON groups
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. GROUP_MEMBERS (Many-to-Many Junction: Users <-> Groups + Invite Status)
-- ----------------------------------------------------------------------------
CREATE TABLE group_members (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id     UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role  VARCHAR(20) NOT NULL DEFAULT 'member'
                 CHECK (member_role IN ('leader', 'member')),
    status       VARCHAR(20) NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'accepted', 'declined')),
    invited_by   UUID REFERENCES users(id) ON DELETE SET NULL,
    responded_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- One membership record per (group, student) pair -> no duplicate invites/members.
    CONSTRAINT uq_group_members_group_user UNIQUE (group_id, user_id),
    -- A group leader must always be an accepted member.
    CONSTRAINT chk_group_members_leader_accepted CHECK (
        member_role <> 'leader' OR status = 'accepted'
    ),
    -- Keep responded_at consistent with acceptance/decline status.
    CONSTRAINT chk_group_members_responded_at CHECK (
        (status = 'pending' AND responded_at IS NULL)
        OR
        (status IN ('accepted', 'declined') AND responded_at IS NOT NULL)
    )
);

CREATE INDEX idx_group_members_user_status ON group_members (user_id, status);
CREATE INDEX idx_group_members_group_status ON group_members (group_id, status);

-- ----------------------------------------------------------------------------
-- 4. ASSIGNMENTS (Posted by Admins/Professors)
-- ----------------------------------------------------------------------------
CREATE TABLE assignments (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title         VARCHAR(200) NOT NULL CHECK (LENGTH(TRIM(title)) >= 3),
    description   TEXT NOT NULL CHECK (LENGTH(TRIM(description)) >= 5),
    due_date      TIMESTAMPTZ NOT NULL,
    onedrive_link TEXT NOT NULL CHECK (onedrive_link ~* '^https?://'),
    assign_to_all BOOLEAN NOT NULL DEFAULT TRUE,
    created_by    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assignments_due_date ON assignments (due_date);
CREATE INDEX idx_assignments_created_by ON assignments (created_by);

CREATE TRIGGER trg_assignments_updated_at
    BEFORE UPDATE ON assignments
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ASSIGNMENT_GROUPS (Many-to-Many Junction: Specific Group Allocation)
-- ----------------------------------------------------------------------------
-- Used when assignments.assign_to_all = FALSE.
CREATE TABLE assignment_groups (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    group_id      UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_assignment_groups_pair UNIQUE (assignment_id, group_id)
);

CREATE INDEX idx_assignment_groups_group_id ON assignment_groups (group_id);

-- ----------------------------------------------------------------------------
-- 6. SUBMISSIONS (Two-Step Group Submission Confirmations)
-- ----------------------------------------------------------------------------
-- Note: Joineazy records self-reported confirmation only; it does NOT verify
-- actual file uploads inside Microsoft OneDrive.
CREATE TABLE submissions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    group_id      UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    confirmed_by  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status        VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                  CHECK (status IN ('confirmed', 'reverted')),
    step_one_at   TIMESTAMPTZ NOT NULL,
    confirmed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reverted_at   TIMESTAMPTZ,
    notes         TEXT,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Exactly one submission state row per (assignment, group) -> no duplicates.
    CONSTRAINT uq_submissions_assignment_group UNIQUE (assignment_id, group_id),
    CONSTRAINT chk_submissions_reverted_at CHECK (
        (status = 'reverted' AND reverted_at IS NOT NULL)
        OR
        (status = 'confirmed' AND reverted_at IS NULL)
    )
);

CREATE INDEX idx_submissions_group_id ON submissions (group_id);
CREATE INDEX idx_submissions_status ON submissions (status);
CREATE INDEX idx_submissions_confirmed_by ON submissions (confirmed_by);

CREATE TRIGGER trg_submissions_updated_at
    BEFORE UPDATE ON submissions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
