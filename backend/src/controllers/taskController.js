import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as taskService from '../services/taskService.js';

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.body, req.user);

  return new ApiResponse(
    HTTP_STATUS.CREATED,
    'Task created successfully',
    { task }
  ).send(res);
});

export const getTasks = asyncHandler(async (req, res) => {
  const { tasks, meta } = await taskService.listTasks(req.query, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Tasks fetched successfully',
    { tasks },
    meta
  ).send(res);
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Task fetched successfully',
    { task }
  ).send(res);
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.params.id, req.body, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Task updated successfully',
    { task }
  ).send(res);
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTaskStatus(
    req.params.id,
    req.body.status,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    `Task status updated to ${task.status}`,
    { task }
  ).send(res);
});

export const deleteTask = asyncHandler(async (req, res) => {
  const summary = await taskService.deleteTask(req.params.id, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Task and associated data deleted successfully',
    summary
  ).send(res);
});