import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ROLES } from '../constants/roles.js';
import { TASK_STATUS } from '../constants/taskEnums.js';
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const USER_PUBLIC_FIELDS = 'name email role avatar isActive';

// --- Reusable Authorization Helpers (also used in Modules 7 & 8) ---

export const isProjectMember = (project, userId) => {
  const targetId = String(userId);
  const ownerId = String(project.owner?._id || project.owner);
  if (ownerId === targetId) return true;
  return (project.members || []).some((m) => String(m._id || m) === targetId);
};

export const canAccessProject = (project, user) => {
  if (user.role === ROLES.ADMIN) return true;
  return isProjectMember(project, user._id);
};

export const canManageProject = (project, user) => {
  if (user.role === ROLES.ADMIN) return true;
  const ownerId = String(project.owner?._id || project.owner);
  return user.role === ROLES.MANAGER && ownerId === String(user._id);
};

// --- Project CRUD & Membership Services ---

export const createProject = async (payload, actingUser) => {
  const uniqueMemberIds = [
    ...new Set([String(actingUser._id), ...(payload.members || []).map(String)]),
  ];

  // Verify every provided member ID maps to an active user
  const validUsers = await User.find({
    _id: { $in: uniqueMemberIds },
    isActive: true,
  }).select('_id');

  if (validUsers.length !== uniqueMemberIds.length) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'One or more selected team members do not exist or are inactive.'
    );
  }

  const project = await Project.create({
    name: payload.name,
    description: payload.description || '',
    status: payload.status,
    startDate: payload.startDate ?? null,
    dueDate: payload.dueDate ?? null,
    owner: actingUser._id,
    members: uniqueMemberIds,
  });

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  return {
    ...project.toJSON(),
    taskStats: { total: 0, completed: 0 },
  };
};

export const listProjects = async (query, actingUser) => {
  const { search, status, sortBy = 'createdAt', sortOrder = 'desc' } = query;
  const { page, limit, skip } = parsePagination(query);

  const filter = {};

  // Role-scoped visibility: Admin sees all; Manager & Member see projects they own/belong to
  if (actingUser.role !== ROLES.ADMIN) {
    filter.$or = [{ owner: actingUser._id }, { members: actingUser._id }];
  }

  if (status) {
    filter.status = status;
  }

  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    const searchCondition = [{ name: safePattern }, { description: safePattern }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
      delete filter.$or;
    } else {
      filter.$or = searchCondition;
    }
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('owner', USER_PUBLIC_FIELDS)
      .populate('members', USER_PUBLIC_FIELDS)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  // Aggregate task progress counts in a single query (avoids N+1 queries)
  const projectIds = projects.map((p) => p._id);
  const taskCounts =
    projectIds.length > 0
      ? await Task.aggregate([
          { $match: { projectId: { $in: projectIds } } },
          {
            $group: {
              _id: '$projectId',
              total: { $sum: 1 },
              completed: {
                $sum: {
                  $cond: [{ $eq: ['$status', TASK_STATUS.COMPLETED] }, 1, 0],
                },
              },
            },
          },
        ])
      : [];

  const statsMap = new Map(
    taskCounts.map((item) => [
      String(item._id),
      { total: item.total, completed: item.completed },
    ])
  );

  const enrichedProjects = projects.map((p) => ({
    ...p.toJSON(),
    taskStats: statsMap.get(String(p._id)) || { total: 0, completed: 0 },
  }));

  return {
    projects: enrichedProjects,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const getProjectById = async (projectId, actingUser) => {
  const project = await Project.findById(projectId)
    .populate('owner', USER_PUBLIC_FIELDS)
    .populate('members', USER_PUBLIC_FIELDS);

  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
  }

  if (!canAccessProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to view this project.'
    );
  }

  const statusAggregation = await Task.aggregate([
    { $match: { projectId: project._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = {};
  let totalTasks = 0;
  for (const row of statusAggregation) {
    byStatus[row._id] = row.count;
    totalTasks += row.count;
  }

  return {
    ...project.toJSON(),
    taskStats: {
      total: totalTasks,
      completed: byStatus[TASK_STATUS.COMPLETED] || 0,
      byStatus,
    },
  };
};

export const updateProject = async (projectId, payload, actingUser) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
  }

  if (!canManageProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only an Admin or the project owner can update this project.'
    );
  }

  const nextStartDate =
    payload.startDate !== undefined ? payload.startDate : project.startDate;
  const nextDueDate =
    payload.dueDate !== undefined ? payload.dueDate : project.dueDate;

  if (nextStartDate && nextDueDate && nextDueDate < nextStartDate) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Due date cannot be earlier than start date.'
    );
  }

  if (payload.name !== undefined) project.name = payload.name;
  if (payload.description !== undefined) project.description = payload.description;
  if (payload.status !== undefined) project.status = payload.status;
  if (payload.startDate !== undefined) project.startDate = payload.startDate;
  if (payload.dueDate !== undefined) project.dueDate = payload.dueDate;

  await project.save();

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  return project.toJSON();
};

export const deleteProject = async (projectId, actingUser) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
  }

  if (!canManageProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only an Admin or the project owner can delete this project.'
    );
  }

  // Safely cascade-delete associated tasks, comments, and activity records
  const projectTasks = await Task.find({ projectId: project._id }).select('_id');
  const taskIds = projectTasks.map((t) => t._id);

  const [commentResult, activityResult, taskResult] = await Promise.all([
    taskIds.length > 0
      ? Comment.deleteMany({ taskId: { $in: taskIds } })
      : { deletedCount: 0 },
    Activity.deleteMany({ projectId: project._id }),
    Task.deleteMany({ projectId: project._id }),
  ]);

  await project.deleteOne();

  return {
    deletedProjectId: String(project._id),
    deletedTasksCount: taskResult.deletedCount || 0,
    deletedCommentsCount: commentResult.deletedCount || 0,
    deletedActivitiesCount: activityResult.deletedCount || 0,
  };
};

export const addProjectMembers = async (projectId, memberIds, actingUser) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
  }

  if (!canManageProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only an Admin or the project owner can add project members.'
    );
  }

  const validUsers = await User.find({
    _id: { $in: memberIds },
    isActive: true,
  }).select('_id');

  if (validUsers.length !== memberIds.length) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'One or more users do not exist or are inactive.'
    );
  }

  const existingIds = new Set(project.members.map(String));
  let addedCount = 0;

  for (const id of memberIds) {
    if (!existingIds.has(String(id))) {
      project.members.push(id);
      existingIds.add(String(id));
      addedCount += 1;
    }
  }

  await project.save();

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  return {
    project: project.toJSON(),
    addedCount,
  };
};

export const removeProjectMember = async (projectId, memberId, actingUser) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
  }

  if (!canManageProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only an Admin or the project owner can remove project members.'
    );
  }

  if (String(project.owner) === String(memberId)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'The project owner cannot be removed from the project.'
    );
  }

  const wasMember = project.members.some((m) => String(m) === String(memberId));
  if (!wasMember) {
    throw new ApiError(
      HTTP_STATUS.NOT_FOUND,
      'User is not a member of this project.'
    );
  }

  project.members = project.members.filter((m) => String(m) !== String(memberId));
  await project.save();

  // Unassign any non-completed tasks in this project assigned to the removed user
  const unassignedResult = await Task.updateMany(
    {
      projectId: project._id,
      assignedTo: memberId,
      status: { $nin: [TASK_STATUS.COMPLETED, TASK_STATUS.CANCELLED] },
    },
    { $set: { assignedTo: null } }
  );

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  return {
    project: project.toJSON(),
    unassignedTasksCount: unassignedResult.modifiedCount || 0,
  };
};