import { HTTP_STATUS } from '../constants/httpStatus.js';
import { Activity } from '../models/Activity.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { canAccessProject } from './projectService.js';

const ACTOR_PUBLIC_FIELDS = 'name email role avatar';

export const recordActivity = async ({
  taskId,
  projectId,
  actorId,
  action,
  details = {},
}) => {
  return Activity.create({
    taskId,
    projectId,
    actor: actorId,
    action,
    details,
  });
};

export const recordActivities = async (entries = []) => {
  if (!entries.length) return [];
  return Activity.insertMany(
    entries.map((entry) => ({
      taskId: entry.taskId,
      projectId: entry.projectId,
      actor: entry.actorId,
      action: entry.action,
      details: entry.details || {},
    }))
  );
};

export const getTaskActivity = async (taskId, query, actingUser) => {
  const task = await Task.findById(taskId).select('_id projectId');
  if (!task) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Task not found');
  }

  const project = await Project.findById(task.projectId).select('_id owner members');
  if (!project) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Parent project not found');
  }

  if (!canAccessProject(project, actingUser)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to view activity for this task.'
    );
  }

  const { page, limit, skip } = parsePagination(query);
  const filter = { taskId: task._id };

  if (query.action) {
    filter.action = query.action;
  }

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('actor', ACTOR_PUBLIC_FIELDS)
      .populate('taskId', 'title status priority')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(filter),
  ]);

  return {
    activities: activities.map((a) => a.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  };
};