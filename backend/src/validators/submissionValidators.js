import { z } from 'zod';

export const confirmSubmissionSchema = z.object({
  assignmentId: z.string().uuid('Invalid assignment ID format.'),
  groupId: z.string().uuid('Invalid group ID format.'),
  stepOneConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Step 1 confirmation is required.' }),
  }),
  stepTwoConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Final step 2 confirmation is required.' }),
  }),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const revertSubmissionSchema = z.object({
  assignmentId: z.string().uuid('Invalid assignment ID format.'),
  groupId: z.string().uuid('Invalid group ID format.'),
});

export const assignmentParamSchema = z.object({
  assignmentId: z.string().uuid('Invalid assignment ID format.'),
});
