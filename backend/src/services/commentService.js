import { ACTIVITY_ACTION } from '../constants/taskEnums.js';
import { Comment } from '../models/Comment.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { getAccessibleTaskOrThrow } from './taskService.js';

const AUTHOR_PUBLIC_FIELDS = 'name email role avatar';

export const addTaskComment = async (taskId, content, actingUser) => {
  const { task } = await getAccessibleTaskOrThrow(taskId, actingUser);

  const comment = await Comment.create({
    taskId: task._id,
    author: actingUser._id,
    content,
  });

  await recordActivity({
    taskId: task._id,
    projectId: task.projectId,
    actorId: actingUser._id,
    action: ACTIVITY_ACTION.COMMENT_ADDED,
    details: {
      commentId: String(comment._id),
      preview: content.length > 100 ? `${content.slice(0, 100)}...` : content,
    },
  });

  await comment.populate('author', AUTHOR_PUBLIC_FIELDS);
  return comment.toJSON();
};

export const getTaskComments = async (taskId, query, actingUser) => {
  const { task } = await getAccessibleTaskOrThrow(taskId, actingUser);
  const { page, limit, skip } = parsePagination(query);
  const sortDirection = query.sortOrder === 'desc' ? -1 : 1;

  const [comments, total] = await Promise.all([
    Comment.find({ taskId: task._id })
      .populate('author', AUTHOR_PUBLIC_FIELDS)
      .sort({ createdAt: sortDirection })
      .skip(skip)
      .limit(limit),
    Comment.countDocuments({ taskId: task._id }),
  ]);

  return {
    comments: comments.map((c) => c.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  };
};