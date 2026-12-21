import { Router } from 'express';
import mongoose from 'mongoose';
import { getDbStatus } from '../config/db.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import '../models/index.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import projectRoutes from './projectRoutes.js';
import taskRoutes from './taskRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const healthData = {
    status: 'ok',
    database: getDbStatus(),
    models: mongoose.modelNames(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  return new ApiResponse(
    HTTP_STATUS.OK,
    'API server is running',
    healthData
  ).send(res);
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;