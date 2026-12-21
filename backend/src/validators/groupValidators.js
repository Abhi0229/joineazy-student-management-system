import { z } from 'zod';

export const uuidParamSchema = z.object({
  groupId: z.string().uuid('Invalid group ID format.'),
});

export const groupMemberParamsSchema = z.object({
  groupId: z.string().uuid('Invalid group ID format.'),
  userId: z.string().uuid('Invalid user ID format.'),
});

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Group name must be at least 2 characters.')
    .max(120, 'Group name must be at most 120 characters.'),
  description: z.string().trim().max(500).optional().nullable(),
});

export const updateGroupSchema = z.object({
  name: z.string().trim().min(2, 'Group name must be at least 2 characters.').max(120).optional(),
  description: z.string().trim().max(500).optional().nullable(),
});

export const inviteMemberSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, 'Enter a valid student email or student ID.')
    .max(255),
});

export const respondInviteSchema = z.object({
  status: z.enum(['accepted', 'declined'], {
    errorMap: () => ({ message: 'Status must be either "accepted" or "declined".' }),
  }),
});
