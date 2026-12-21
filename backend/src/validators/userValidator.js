import { z } from 'zod';
import { ROLE_VALUES } from '../constants/roles.js';

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(ROLE_VALUES).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  sortBy: z.enum(['name', 'email', 'role', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(ROLE_VALUES, {
    required_error: 'Role is required',
    invalid_type_error: `Role must be one of: ${ROLE_VALUES.join(', ')}`,
  }),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({
    required_error: 'isActive boolean value is required',
    invalid_type_error: 'isActive must be a boolean',
  }),
});