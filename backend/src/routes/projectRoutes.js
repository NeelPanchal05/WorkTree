import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import * as projectController from '../controllers/projectController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { idParamSchema } from '../validators/commonValidator.js';
import {
  addProjectMembersSchema,
  createProjectSchema,
  listProjectsQuerySchema,
  removeMemberParamSchema,
  updateProjectSchema,
} from '../validators/projectValidator.js';

const router = Router();

router.use(authenticate);

// Create project (Admin & Manager only)
router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ body: createProjectSchema }),
  projectController.createProject
);

// List accessible projects (role-scoped inside service)
router.get(
  '/',
  validate({ query: listProjectsQuerySchema }),
  projectController.getProjects
);

// Get single project details (access checked inside service)
router.get(
  '/:id',
  validate({ params: idParamSchema }),
  projectController.getProjectById
);

// Update project (Admin or Project Owner checked inside service)
router.put(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ params: idParamSchema, body: updateProjectSchema }),
  projectController.updateProject
);

// Delete project + safe cascade cleanup (Admin or Project Owner)
router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ params: idParamSchema }),
  projectController.deleteProject
);

// Project team member management (Admin or Project Owner)
router.post(
  '/:id/members',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ params: idParamSchema, body: addProjectMembersSchema }),
  projectController.addProjectMembers
);

router.delete(
  '/:id/members/:userId',
  authorizeRoles(ROLES.ADMIN, ROLES.MANAGER),
  validate({ params: removeMemberParamSchema }),
  projectController.removeProjectMember
);

export default router;