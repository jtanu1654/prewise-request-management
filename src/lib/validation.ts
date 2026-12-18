
import { z } from 'zod';

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters.')
    .max(120),

  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(5000),

  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(60)
    .optional(),

  priority: z
    .enum(['Low', 'Medium', 'High'])
    .optional()
});

export const updateRequestSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(5000).optional()
  })
  .refine(
    v => Object.keys(v).length > 0,
    'At least one field is required.'
  );

export const transitionSchema = z.object({
  action: z.enum(['submit', 'approve', 'reject', 'cancel']),
  reviewerNote: z.string().trim().max(1000).optional()
});

export const roleSchema = z.enum(['Creator', 'Reviewer']);
