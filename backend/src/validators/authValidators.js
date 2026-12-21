import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .regex(/[A-Za-z]/, 'Password must include at least one letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(255),
  studentId: z
    .string()
    .trim()
    .min(2, 'Student ID must be at least 2 characters.')
    .max(50)
    .transform((val) => val.toUpperCase()),
  password: passwordSchema,
});

export const registerProfessorSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(255),
  inviteCode: z.string().trim().min(1, 'Faculty access code is required.').max(120),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});
