import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiError } from '../utils/ApiError.js';

export const notFoundHandler = (req, _res, next) => {
  next(
    new ApiError(
      HTTP_STATUS.NOT_FOUND,
      `Route not found: ${req.method} ${req.originalUrl}`
    )
  );
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  // Zod schema validation errors
  if (err instanceof ZodError) {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));
  }
  // Mongoose invalid ObjectId / type cast errors
  else if (err.name === 'CastError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = `Invalid value for ${err.path}: ${err.value}`;
  }
  // Mongoose schema validation errors
  else if (err.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Database validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }
  // MongoDB duplicate key errors (e.g., unique email)
  else if (err.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An entry with this ${duplicateField} already exists`;
    errors = [{ field: duplicateField, message }];
  }
  // JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = HTTP_STATUS.UNAUTHORIZED;
    message = 'Authentication token has expired';
  }

  // Hide unexpected internal details in production
  if (env.isProduction && statusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    message = 'An unexpected server error occurred';
    errors = null;
  }

  const response = {
    success: false,
    message,
  };

  if (errors) {
    response.errors = errors;
  }

  if (!env.isProduction && err.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};