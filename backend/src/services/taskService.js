import mongoose from 'mongoose';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ROLES } from '../constants/roles.js';
import { ACTIVITY_ACTION, TASK_PRIORITY, TASK_STATUS } from '../constants/taskEnums.js';
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordActivities, recordActivity } from './activityService.js';
import { canAccessProject, isProjectMember } from './projectService.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const USER_PUBLIC_FIELDS = 'name email role avatar isActive';

const TASK_POPULATE_CONFIG = [
  { path: 'projectId', select: 'name status owner' },
  { path: 'assignedTo', select: USER_PUBLIC_FIELDS },
  { path: 'createdBy', select: USER_PUBLIC_FIELDS },
];

// --- Reusable Authorization & Business Rule Helpers ---

export const canEditTask = (task, project, user) => {
  if (user.role === ROLES.ADMIN) return true;
  if (!canAccessProject(project, user)) return false;
  if (user.role === ROLES.MANAGER) return true;

  const userId = String(user._id);
  const assigneeId = task.assignedTo ? String(task.assignedTo._id || task.assignedTo) : null;
  const creatorId = String(task.createdBy._id || task.createdBy);
  return assigneeId === userId || creatorId === userId;
};

export const canDeleteTask = (task, project, user) => {
  if (user.role === ROLES.ADMIN) return true;
  if (!canAccessProject(project, user)) return false;
  if (user.role === ROLES.MANAGER) return true;

  const creatorId = String(task.createdBy._id || task.createdBy);
  return creatorId === String(user._id);
};

export const getAccessibleTaskOrThrow = async (taskId, actingUser) => {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Task not found');
  }

  const project = await Project.findById(task.projectId);
  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Parent project not found');
  }

  if (!canAccessProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to access this task.'
    );
  }

  return { task, project };
};

const validateAssigneeForProject = async (assigneeId, project) => {
  if (!assigneeId) return null;

  const assignee = await User.findById(assigneeId).select('_id name isActive');
  if (!assignee || !assignee.isActive) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Assigned user does not exist or is inactive.'
    );
  }

  if (!isProjectMember(project, assignee._id)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Cannot assign a task to a user who is not a member of this project.'
    );
  }

  return assignee;
};

const validateStatusTransition = ({ currentStatus, nextStatus, nextAssignedTo }) => {
  if (nextStatus === TASK_STATUS.COMPLETED) {
    if (!nextAssignedTo) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'A task cannot be marked Completed until it is assigned to a project member.'
      );
    }

    if (currentStatus === TASK_STATUS.CANCELLED) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'A Cancelled task cannot be marked Completed directly. Reopen it to Todo or In Progress first.'
      );
    }
  }
};

const formatUserSummary = (userDoc) =>
  userDoc ? { id: String(userDoc._id), name: userDoc.name } : null;

// --- Task CRUD Services ---

export const createTask = async (payload, actingUser) => {
  const project = await Project.findById(payload.projectId);
  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
  }

  if (!canAccessProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to create tasks in this project.'
    );
  }

  const assignedTo = payload.assignedTo ?? null;

  // Members cannot assign newly created tasks to other team members
  if (
    actingUser.role === ROLES.MEMBER &&
    assignedTo &&
    String(assignedTo) !== String(actingUser._id)
  ) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only Managers and Admins can assign tasks to other team members.'
    );
  }

  const assigneeDoc = await validateAssigneeForProject(assignedTo, project);

  validateStatusTransition({
    currentStatus: null,
    nextStatus: payload.status,
    nextAssignedTo: assignedTo,
  });

  const task = await Task.create({
    title: payload.title,
    description: payload.description || '',
    projectId: project._id,
    assignedTo,
    createdBy: actingUser._id,
    priority: payload.priority,
    status: payload.status,
    dueDate: payload.dueDate ?? null,
    labels: payload.labels || [],
  });

  // Record creation (and initial assignment if assigned on creation)
  const activityEntries = [
    {
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.TASK_CREATED,
      details: {
        title: task.title,
        status: task.status,
        priority: task.priority,
      },
    },
  ];

  if (assigneeDoc) {
    activityEntries.push({
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.TASK_ASSIGNED,
      details: {
        from: null,
        to: formatUserSummary(assigneeDoc),
      },
    });
  }

  await recordActivities(activityEntries);

  await task.populate(TASK_POPULATE_CONFIG);
  return task.toJSON();
};

export const listTasks = async (query, actingUser) => {
  const {
    search,
    projectId,
    status,
    priority,
    assignedTo,
    label,
    dueAfter,
    dueBefore,
    overdue,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const { page, limit, skip } = parsePagination(query);
  const andConditions = [];

  if (projectId) {
    const project = await Project.findById(projectId).select('_id owner members');
    if (!project) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Project not found');
    }
    if (!canAccessProject(project, actingUser)) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'You do not have permission to view tasks in this project.'
      );
    }
    andConditions.push({ projectId: new mongoose.Types.ObjectId(projectId) });
  } else if (actingUser.role !== ROLES.ADMIN) {
    const accessibleProjects = await Project.find({
      $or: [{ owner: actingUser._id }, { members: actingUser._id }],
    }).select('_id');

    if (accessibleProjects.length === 0) {
      return {
        tasks: [],
        meta: buildPaginationMeta({ page, limit, total: 0 }),
      };
    }

    andConditions.push({
      projectId: { $in: accessibleProjects.map((p) => p._id) },
    });
  }

  if (status?.length) {
    andConditions.push({ status: { $in: status } });
  }

  if (priority?.length) {
    andConditions.push({ priority: { $in: priority } });
  }

  if (assignedTo === 'me') {
    andConditions.push({ assignedTo: new mongoose.Types.ObjectId(actingUser._id) });
  } else if (assignedTo === 'unassigned') {
    andConditions.push({ assignedTo: null });
  } else if (assignedTo) {
    andConditions.push({ assignedTo: new mongoose.Types.ObjectId(assignedTo) });
  }

  if (label) {
    andConditions.push({ labels: new RegExp(`^${escapeRegex(label)}$`, 'i') });
  }

  if (dueAfter || dueBefore) {
    const dueRange = {};
    if (dueAfter) dueRange.$gte = dueAfter;
    if (dueBefore) dueRange.$lte = dueBefore;
    andConditions.push({ dueDate: dueRange });
  }

  if (overdue === true) {
    andConditions.push({
      dueDate: { $lt: new Date(), $ne: null },
      status: { $nin: [TASK_STATUS.COMPLETED, TASK_STATUS.CANCELLED] },
    });
  }

  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    andConditions.push({
      $or: [
        { title: safePattern },
        { description: safePattern },
        { labels: safePattern },
      ],
    });
  }

  const filter = andConditions.length > 0 ? { $and: andConditions } : {};
  const sortDirection = sortOrder === 'asc' ? 1 : -1;

  let tasks;
  let total;

  if (sortBy === 'priority') {
    const pipeline = [
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', TASK_PRIORITY.CRITICAL] }, then: 4 },
                { case: { $eq: ['$priority', TASK_PRIORITY.HIGH] }, then: 3 },
                { case: { $eq: ['$priority', TASK_PRIORITY.MEDIUM] }, then: 2 },
                { case: { $eq: ['$priority', TASK_PRIORITY.LOW] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: sortDirection, createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { priorityRank: 0, __v: 0 } },
    ];

    const [rawTasks, count] = await Promise.all([
      Task.aggregate(pipeline),
      Task.countDocuments(filter),
    ]);

    tasks = await Task.populate(rawTasks, TASK_POPULATE_CONFIG);
    total = count;
  } else {
    const sort =
      sortBy === 'createdAt'
        ? { createdAt: sortDirection }
        : { [sortBy]: sortDirection, createdAt: -1 };

    const [docs, count] = await Promise.all([
      Task.find(filter)
        .populate(TASK_POPULATE_CONFIG)
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Task.countDocuments(filter),
    ]);

    tasks = docs.map((t) => t.toJSON());
    total = count;
  }

  return {
    tasks,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const getTaskById = async (taskId, actingUser) => {
  const { task } = await getAccessibleTaskOrThrow(taskId, actingUser);
  await task.populate(TASK_POPULATE_CONFIG);
  return task.toJSON();
};

export const updateTask = async (taskId, payload, actingUser) => {
  const { task, project } = await getAccessibleTaskOrThrow(taskId, actingUser);

  if (!canEditTask(task, project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to update this task.'
    );
  }

  const prevStatus = task.status;
  const prevPriority = task.priority;
  const prevTitle = task.title;
  const prevDescription = task.description;
  const prevDueDate = task.dueDate ? task.dueDate.toISOString() : null;
  const prevLabels = JSON.stringify(task.labels || []);

  const currentAssigneeId = task.assignedTo ? String(task.assignedTo) : null;
  const nextAssigneeId =
    payload.assignedTo !== undefined
      ? payload.assignedTo
        ? String(payload.assignedTo)
        : null
      : currentAssigneeId;

  let nextAssigneeDoc = null;
  const assigneeChanged = nextAssigneeId !== currentAssigneeId;

  if (assigneeChanged) {
    if (actingUser.role === ROLES.MEMBER) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'Only Managers and Admins can reassign tasks.'
      );
    }
    nextAssigneeDoc = await validateAssigneeForProject(nextAssigneeId, project);
  }

  const nextStatus = payload.status !== undefined ? payload.status : task.status;
  validateStatusTransition({
    currentStatus: task.status,
    nextStatus,
    nextAssignedTo: nextAssigneeId,
  });

  if (payload.title !== undefined) task.title = payload.title;
  if (payload.description !== undefined) task.description = payload.description;
  if (payload.assignedTo !== undefined) task.assignedTo = nextAssigneeId;
  if (payload.priority !== undefined) task.priority = payload.priority;
  if (payload.status !== undefined) task.status = payload.status;
  if (payload.dueDate !== undefined) task.dueDate = payload.dueDate;
  if (payload.labels !== undefined) task.labels = payload.labels;

  await task.save();

  // Build granular activity entries for every tracked change
  const activityEntries = [];

  if (assigneeChanged) {
    const prevAssigneeDoc = currentAssigneeId
      ? await User.findById(currentAssigneeId).select('_id name')
      : null;

    activityEntries.push({
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.TASK_ASSIGNED,
      details: {
        from: formatUserSummary(prevAssigneeDoc),
        to: formatUserSummary(nextAssigneeDoc),
      },
    });
  }

  if (task.status !== prevStatus) {
    activityEntries.push({
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.STATUS_CHANGED,
      details: { from: prevStatus, to: task.status },
    });
  }

  if (task.priority !== prevPriority) {
    activityEntries.push({
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.PRIORITY_CHANGED,
      details: { from: prevPriority, to: task.priority },
    });
  }

  const updatedFields = [];
  if (task.title !== prevTitle) updatedFields.push('title');
  if (task.description !== prevDescription) updatedFields.push('description');
  const nextDueDateIso = task.dueDate ? task.dueDate.toISOString() : null;
  if (nextDueDateIso !== prevDueDate) updatedFields.push('dueDate');
  if (JSON.stringify(task.labels || []) !== prevLabels) updatedFields.push('labels');

  if (updatedFields.length > 0) {
    activityEntries.push({
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.TASK_UPDATED,
      details: { updatedFields },
    });
  }

  await recordActivities(activityEntries);

  await task.populate(TASK_POPULATE_CONFIG);
  return task.toJSON();
};

export const updateTaskStatus = async (taskId, newStatus, actingUser) => {
  const { task, project } = await getAccessibleTaskOrThrow(taskId, actingUser);

  if (!canEditTask(task, project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to change the status of this task.'
    );
  }

  validateStatusTransition({
    currentStatus: task.status,
    nextStatus: newStatus,
    nextAssignedTo: task.assignedTo,
  });

  const prevStatus = task.status;
  if (prevStatus !== newStatus) {
    task.status = newStatus;
    await task.save();

    await recordActivity({
      taskId: task._id,
      projectId: project._id,
      actorId: actingUser._id,
      action: ACTIVITY_ACTION.STATUS_CHANGED,
      details: { from: prevStatus, to: newStatus },
    });
  }

  await task.populate(TASK_POPULATE_CONFIG);
  return task.toJSON();
};

export const deleteTask = async (taskId, actingUser) => {
  const { task, project } = await getAccessibleTaskOrThrow(taskId, actingUser);

  if (!canDeleteTask(task, project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to delete this task.'
    );
  }

  const [commentResult, activityResult] = await Promise.all([
    Comment.deleteMany({ taskId: task._id }),
    Activity.deleteMany({ taskId: task._id }),
  ]);

  await task.deleteOne();

  return {
    deletedTaskId: String(task._id),
    deletedCommentsCount: commentResult.deletedCount || 0,
    deletedActivitiesCount: activityResult.deletedCount || 0,
  };
};