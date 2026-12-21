import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { idParamSchema } from '../validators/commonValidator.js';
import {
  listUsersQuerySchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../validators/userValidator.js';

const router = Router();

// All user management routes require authentication
router.use(authenticate);

// Admin & Manager can view/search team members
router.get(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ query: listUsersQuerySchema }),
  userController.getUsers
);

router.get(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ params: idParamSchema }),
  userController.getUser
);

// Only Admin can modify roles or deactivate/activate accounts
router.patch(
  '/:id/role',
  authorizeRoles(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateUserRoleSchema }),
  userController.changeUserRole
);

router.patch(
  '/:id/status',
  authorizeRoles(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateUserStatusSchema }),
  userController.changeUserStatus
);

export default router;