import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ROLES } from '../constants/roles.js';
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const registerUser = async ({ name, email, password, role }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      'An account with this email already exists'
    );
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || ROLES.MEMBER,
    authProvider: 'local',
  });

  return user;
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Your account has been deactivated. Contact an administrator.'
    );
  }

  if (!user.password) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      `This account uses ${user.authProvider} sign-in. Please continue with ${user.authProvider}.`
    );
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  return user;
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }
  return user;
};

export const updateUserProfile = async (
  userId,
  { name, avatar, currentPassword, newPassword }
) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar;

  if (newPassword) {
    if (user.password) {
      if (!currentPassword) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'Current password is required to set a new password'
        );
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        throw new ApiError(
          HTTP_STATUS.UNAUTHORIZED,
          'Current password is incorrect'
        );
      }
    }
    user.password = newPassword;
  }

  await user.save();
  return user;
};

export const deleteUserAccount = async (userId, currentPassword) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
  }

  if (!user.password) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Your account was created via social sign-in and has no password yet. Set a password in Profile Settings first, then confirm deletion.'
    );
  }

  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Current password is incorrect'
    );
  }

  // Prevent deleting the last active Admin account
  if (user.role === ROLES.ADMIN && user.isActive) {
    const activeAdminCount = await User.countDocuments({
      role: ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdminCount <= 1) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Cannot delete the last active Admin account. Promote another user to Admin first.'
      );
    }
  }

  // Cascade-delete projects owned by this user (and their tasks/comments/activities)
  const ownedProjects = await Project.find({ owner: user._id }).select('_id');
  const ownedProjectIds = ownedProjects.map((p) => p._id);

  if (ownedProjectIds.length > 0) {
    const ownedProjectTasks = await Task.find({
      projectId: { $in: ownedProjectIds },
    }).select('_id');
    const ownedTaskIds = ownedProjectTasks.map((t) => t._id);

    await Promise.all([
      ownedTaskIds.length > 0
        ? Comment.deleteMany({ taskId: { $in: ownedTaskIds } })
        : Promise.resolve(),
      Activity.deleteMany({ projectId: { $in: ownedProjectIds } }),
      Task.deleteMany({ projectId: { $in: ownedProjectIds } }),
      Project.deleteMany({ _id: { $in: ownedProjectIds } }),
    ]);
  }

  // Remove user from other projects and unassign tasks assigned to them
  await Promise.all([
    Project.updateMany({ members: user._id }, { $pull: { members: user._id } }),
    Task.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } }),
  ]);

  await user.deleteOne();
  return { deletedUserId: String(user._id) };
};