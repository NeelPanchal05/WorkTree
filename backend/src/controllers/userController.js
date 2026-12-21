import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as userService from '../services/userService.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { users, meta } = await userService.listUsers(req.query);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Users fetched successfully',
    { users },
    meta
  ).send(res);
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'User fetched successfully',
    { user }
  ).send(res);
});

export const changeUserRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(
    req.params.id,
    req.body.role,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    `User role updated to ${user.role}`,
    { user }
  ).send(res);
});

export const changeUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(
    req.params.id,
    req.body.isActive,
    req.user
  );

  return new ApiResponse(
    HTTP_STATUS.OK,
    `User account ${user.isActive ? 'activated' : 'deactivated'}`,
    { user }
  ).send(res);
});