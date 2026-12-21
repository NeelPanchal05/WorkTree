import { z } from 'zod';
import { ACTIVITY_ACTION_VALUES } from '../constants/taskEnums.js';

export const createCommentSchema = z.object({
  content: z
    .string({ required_error: 'Comment content is required' })
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment cannot exceed 2000 characters'),
});

export const listCommentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const listActivityQuerySchema = z.object({
  action: z.enum(ACTIVITY_ACTION_VALUES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});