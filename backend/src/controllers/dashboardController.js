import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as dashboardService from '../services/dashboardService.js';

export const getSummary = asyncHandler(async (req, res) => {
  const dashboard = await dashboardService.getDashboardSummary(req.user);

  return new ApiResponse(
    HTTP_STATUS.OK,
    'Dashboard summary fetched successfully',
    dashboard
  ).send(res);
});