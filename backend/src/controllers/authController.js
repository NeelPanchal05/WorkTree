import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie } from '../utils/jwt.js';
import * as authService from '../services/authService.js';
import * as oauthService from '../services/oauthService.js';

export const register = asyncHandler(async (req, res) => {
  const user = await authService.registerUser(req.body);
  setAuthCookie(res, user);

  return new ApiResponse(
    HTTP_STATUS.CREATED,
    'Account registered successfully',
    { user: user.toJSON() }
  ).send(res);
});

export const login = asyncHandler(async (req, res) => {
  const user = await authService.loginUser(req.body);
  setAuthCookie(res, user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Logged in successfully',
    { user: user.toJSON() }
  ).send(res);
});

export const googleLogin = asyncHandler(async (req, res) => {
  const user = await oauthService.authenticateWithGoogle(req.body.idToken);
  setAuthCookie(res, user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Logged in with Google successfully',
    { user: user.toJSON() }
  ).send(res);
});

export const facebookLogin = asyncHandler(async (req, res) => {
  const user = await oauthService.authenticateWithFacebook(req.body.accessToken);
  setAuthCookie(res, user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Logged in with Facebook successfully',
    { user: user.toJSON() }
  ).send(res);
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Authenticated user fetched',
    { user: user.toJSON() }
  ).send(res);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.user._id, req.body);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Profile updated successfully',
    { user: user.toJSON() }
  ).send(res);
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const result = await authService.deleteUserAccount(
    req.user._id,
    req.body.currentPassword
  );
  clearAuthCookie(res);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Account deleted permanently',
    result
  ).send(res);
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Logged out successfully',
    null
  ).send(res);
});