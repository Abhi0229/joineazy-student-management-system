import { z } from 'zod';

const httpUrlSchema = z
  .string()
  .trim()
  .url('Please enter a valid URL starting with https:// or http://.')
  .refine((val) => /^https?:\/\//i.test(val), {
    message: 'Only http:// and https:// links are allowed.',
  });

export const assignmentIdParamSchema = z.object({
  assignmentId: z.string().uuid('Invalid assignment ID format.'),
});

export const createAssignmentSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
    description: z.string().trim().min(5, 'Description must be at least 5 characters.').max(3000),
    dueDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Please provide a valid due date.',
    }),
    onedriveLink: httpUrlSchema,
    assignToAll: z.boolean().default(true),
    groupIds: z.array(z.string().uuid('Invalid group ID in selection.')).default([]),
  })
  .refine((data) => data.assignToAll || data.groupIds.length > 0, {
    message: 'Select at least one group when not assigning to all students.',
    path: ['groupIds'],
  });

export const updateAssignmentSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().min(5).max(3000).optional(),
    dueDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: 'Please provide a valid due date.',
      })
      .optional(),
    onedriveLink: httpUrlSchema.optional(),
    assignToAll: z.boolean().optional(),
    groupIds: z.array(z.string().uuid('Invalid group ID in selection.')).optional(),
  })
  .refine(
    (data) => {
      if (data.assignToAll === false) {
        return Array.isArray(data.groupIds) && data.groupIds.length > 0;
      }
      return true;
    },
    {
      message: 'Select at least one group when switching to specific groups.',
      path: ['groupIds'],
    }
  );
