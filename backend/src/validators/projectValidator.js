import { z } from 'zod';
import { PROJECT_STATUS_VALUES } from '../constants/taskEnums.js';
import { objectIdSchema } from './commonValidator.js';

const optionalNullableDate = z
  .union([z.string().datetime({ offset: true }), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
  .transform((val) => (val ? new Date(val) : null))
  .optional();

export const createProjectSchema = z
  .object({
    name: z
      .string({ required_error: 'Project name is required' })
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(120, 'Project name cannot exceed 120 characters'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters')
      .optional()
      .default(''),
    status: z.enum(PROJECT_STATUS_VALUES).optional(),
    startDate: optionalNullableDate,
    dueDate: optionalNullableDate,
    members: z.array(objectIdSchema).optional().default([]),
  })
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return data.dueDate >= data.startDate;
      }
      return true;
    },
    {
      message: 'Due date cannot be earlier than start date',
      path: ['dueDate'],
    }
  );

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(120, 'Project name cannot exceed 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters')
      .optional(),
    status: z.enum(PROJECT_STATUS_VALUES).optional(),
    startDate: optionalNullableDate,
    dueDate: optionalNullableDate,
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.status !== undefined ||
      data.startDate !== undefined ||
      data.dueDate !== undefined,
    { message: 'At least one updatable field must be provided' }
  )
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return data.dueDate >= data.startDate;
      }
      return true;
    },
    {
      message: 'Due date cannot be earlier than start date',
      path: ['dueDate'],
    }
  );

export const listProjectsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(PROJECT_STATUS_VALUES).optional(),
  sortBy: z.enum(['name', 'status', 'startDate', 'dueDate', 'createdAt', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const addProjectMembersSchema = z
  .object({
    userId: objectIdSchema.optional(),
    memberIds: z.array(objectIdSchema).min(1).optional(),
  })
  .refine((data) => Boolean(data.userId || data.memberIds?.length), {
    message: 'Provide either userId or a non-empty memberIds array',
  })
  .transform((data) => ({
    memberIds: [
      ...new Set([
        ...(data.userId ? [data.userId] : []),
        ...(data.memberIds || []),
      ]),
    ],
  }));

export const removeMemberParamSchema = z.object({
  id: objectIdSchema,
  userId: objectIdSchema,
});