import { z } from 'zod';
import {
  TASK_PRIORITY,
  TASK_PRIORITY_VALUES,
  TASK_STATUS,
  TASK_STATUS_VALUES,
} from '../constants/taskEnums.js';
import { objectIdSchema } from './commonValidator.js';

const optionalNullableDate = z
  .union([
    z.string().datetime({ offset: true }),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD or ISO 8601 format'),
    z.literal(''),
    z.null(),
  ])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return new Date(val);
  });

const optionalNullableAssignee = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return val;
  });

const labelsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, 'Label cannot be empty')
      .max(30, 'Each label cannot exceed 30 characters')
  )
  .max(10, 'A task cannot have more than 10 labels')
  .transform((labels) => [...new Set(labels)]);

const csvEnumFilter = (allowedValues, fieldName) =>
  z
    .string()
    .trim()
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      return [...new Set(val.split(',').map((item) => item.trim()).filter(Boolean))];
    })
    .refine(
      (items) => !items || items.every((item) => allowedValues.includes(item)),
      {
        message: `Invalid ${fieldName}. Allowed values: ${allowedValues.join(', ')}`,
      }
    );

const dateFilterSchema = (endOfDay = false) =>
  z
    .string()
    .trim()
    .optional()
    .refine(
      (val) =>
        !val ||
        /^\d{4}-\d{2}-\d{2}$/.test(val) ||
        !Number.isNaN(Date.parse(val)),
      { message: 'Invalid date format. Use YYYY-MM-DD or ISO 8601 date.' }
    )
    .transform((val) => {
      if (!val) return undefined;
      if (/^\d{4}-\d{2}-\d{2}$/.test(val) && endOfDay) {
        return new Date(`${val}T23:59:59.999Z`);
      }
      return new Date(val);
    });

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(160, 'Task title cannot exceed 160 characters'),
  description: z
    .string()
    .trim()
    .max(3000, 'Description cannot exceed 3000 characters')
    .optional()
    .default(''),
  projectId: objectIdSchema,
  assignedTo: optionalNullableAssignee,
  priority: z.enum(TASK_PRIORITY_VALUES).optional().default(TASK_PRIORITY.MEDIUM),
  status: z.enum(TASK_STATUS_VALUES).optional().default(TASK_STATUS.TODO),
  dueDate: optionalNullableDate,
  labels: labelsSchema.optional().default([]),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Task title must be at least 2 characters')
      .max(160, 'Task title cannot exceed 160 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(3000, 'Description cannot exceed 3000 characters')
      .optional(),
    assignedTo: optionalNullableAssignee,
    priority: z.enum(TASK_PRIORITY_VALUES).optional(),
    status: z.enum(TASK_STATUS_VALUES).optional(),
    dueDate: optionalNullableDate,
    labels: labelsSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one updatable field must be provided',
  });

export const updateTaskStatusSchema = z.object({
  status: z.enum(TASK_STATUS_VALUES, {
    required_error: 'Task status is required',
    invalid_type_error: `Status must be one of: ${TASK_STATUS_VALUES.join(', ')}`,
  }),
});

export const listTasksQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  projectId: objectIdSchema.optional(),
  status: csvEnumFilter(TASK_STATUS_VALUES, 'status'),
  priority: csvEnumFilter(TASK_PRIORITY_VALUES, 'priority'),
  assignedTo: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) =>
        !val ||
        val === 'me' ||
        val === 'unassigned' ||
        /^[0-9a-fA-F]{24}$/.test(val),
      {
        message: "assignedTo must be a valid ObjectId, 'me', or 'unassigned'",
      }
    ),
  label: z.string().trim().max(30).optional(),
  dueAfter: dateFilterSchema(false),
  dueBefore: dateFilterSchema(true),
  overdue: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  sortBy: z
    .enum(['title', 'priority', 'status', 'dueDate', 'createdAt', 'updatedAt'])
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});