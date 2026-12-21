import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listUsers = async (query) => {
  const { search, role, isActive, sortBy = 'createdAt', sortOrder = 'desc' } = query;
  const { page, limit, skip } = parsePagination(query);

  const filter = {};

  if (role) {
    filter.role = role;
  }

  if (typeof isActive === 'boolean') {
    filter.isActive = isActive;
  }

  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safePattern }, { email: safePattern }];
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map((u) => u.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }
  return user.toJSON();
};

export const updateUserRole = async (targetUserId, newRole, actingUser) => {
  if (String(targetUserId) === String(actingUser._id)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'You cannot change your own role.'
    );
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  // Prevent demoting the last active Admin
  if (targetUser.role === ROLES.ADMIN && newRole !== ROLES.ADMIN) {
    const activeAdminCount = await User.countDocuments({
      role: ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdminCount <= 1) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Cannot demote the last active Admin account.'
      );
    }
  }

  targetUser.role = newRole;
  await targetUser.save();
  return targetUser.toJSON();
};

export const updateUserStatus = async (targetUserId, isActive, actingUser) => {
  if (String(targetUserId) === String(actingUser._id) && !isActive) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'You cannot deactivate your own account.'
    );
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  // Prevent deactivating the last active Admin
  if (targetUser.role === ROLES.ADMIN && targetUser.isActive && !isActive) {
    const activeAdminCount = await User.countDocuments({
      role: ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdminCount <= 1) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Cannot deactivate the last active Admin account.'
      );
    }
  }

  targetUser.isActive = isActive;
  await targetUser.save();
  return targetUser.toJSON();
};