import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as projectService from '../services/projectService.js';

export const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.body, req.user);

  return new ApiResponse(
    HTTP_STATUS.CREATED,
    'Project created successfully',
    { project }
  ).send(res);
});

export const getProjects = asyncHandler(async (req, res) => {
  const { projects, meta } = await projectService.listProjects(req.query, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Projects fetched successfully',
    { projects },
    meta
  ).send(res);
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Project fetched successfully',
    { project }
  ).send(res);
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(
    req.params.id,
    req.body,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Project updated successfully',
    { project }
  ).send(res);
});

export const deleteProject = asyncHandler(async (req, res) => {
  const summary = await projectService.deleteProject(req.params.id, req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Project and associated data deleted successfully',
    summary
  ).send(res);
});

export const addProjectMembers = asyncHandler(async (req, res) => {
  const result = await projectService.addProjectMembers(
    req.params.id,
    req.body.memberIds,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Project members updated successfully',
    result
  ).send(res);
});

export const removeProjectMember = asyncHandler(async (req, res) => {
  const result = await projectService.removeProjectMember(
    req.params.id,
    req.params.userId,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Project member removed successfully',
    result
  ).send(res);
});