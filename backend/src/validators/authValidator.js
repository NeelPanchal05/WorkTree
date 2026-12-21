import { z } from 'zod';
import { ROLES, ROLE_VALUES } from '../constants/roles.js';

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password cannot exceed 128 characters'),
  role: z.enum(ROLE_VALUES).optional().default(ROLES.MEMBER),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name cannot exceed 80 characters')
      .optional(),
    avatar: z
      .string()
      .trim()
      .url('Avatar must be a valid URL')
      .or(z.literal(''))
      .optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z
      .string()
      .min(6, 'New password must be at least 6 characters')
      .max(128, 'New password cannot exceed 128 characters')
      .optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.avatar !== undefined ||
      data.newPassword !== undefined,
    { message: 'At least one field (name, avatar, or newPassword) must be provided' }
  );

export const deleteAccountSchema = z.object({
  currentPassword: z
    .string({ required_error: 'Current password is required to delete your account' })
    .min(1, 'Current password is required to delete your account'),
});

export const googleAuthSchema = z.object({
  idToken: z
    .string({ required_error: 'Google ID token is required' })
    .trim()
    .min(10, 'Invalid Google ID token'),
});

export const facebookAuthSchema = z.object({
  accessToken: z
    .string({ required_error: 'Facebook access token is required' })
    .trim()
    .min(10, 'Invalid Facebook access token'),
});