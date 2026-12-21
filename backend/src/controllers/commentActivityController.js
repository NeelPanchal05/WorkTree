import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as activityService from '../services/activityService.js';
import * as commentService from '../services/commentService.js';

export const addComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addTaskComment(
    req.params.id,
    req.body.content,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.CREATED,
    'Comment added successfully',
    { comment }
  ).send(res);
});

export const getComments = asyncHandler(async (req, res) => {
  const { comments, meta } = await commentService.getTaskComments(
    req.params.id,
    req.query,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Comments fetched successfully',
    { comments },
    meta
  ).send(res);
});

export const getActivity = asyncHandler(async (req, res) => {
  const { activities, meta } = await activityService.getTaskActivity(
    req.params.id,
    req.query,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Task activity history fetched successfully',
    { activities },
    meta
  ).send(res);
});