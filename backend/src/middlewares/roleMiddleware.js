import { HTTP_STATUS } from '../constants/httpStatus.js';
import { hasPermission } from '../constants/permissions.js';
import { ApiError } from '../utils/ApiError.js';

export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(
      new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        'Authentication required before role authorization.'
      )
    );
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        `Access denied. Required role: ${allowedRoles.join(' or ')}.`
      )
    );
  }

  return next();
};

export const authorizePermission = (permission) => (req, _res, next) => {
  if (!req.user) {
    return next(
      new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        'Authentication required before permission check.'
      )
    );
  }

  if (!hasPermission(req.user.role, permission)) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        'You do not have permission to perform this action.'
      )
    );
  }

  return next();
};