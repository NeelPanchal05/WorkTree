import { Router } from 'express';
import * as commentActivityController from '../controllers/commentActivityController.js';
import * as taskController from '../controllers/taskController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { idParamSchema } from '../validators/commonValidator.js';
import {
  createCommentSchema,
  listActivityQuerySchema,
  listCommentsQuerySchema,
} from '../validators/commentActivityValidator.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/taskValidator.js';

const router = Router();

// All task, comment, and activity routes require authentication
router.use(authenticate);

// Task CRUD
router.post('/', validate({ body: createTaskSchema }), taskController.createTask);
router.get('/', validate({ query: listTasksQuerySchema }), taskController.getTasks);
router.get('/:id', validate({ params: idParamSchema }), taskController.getTaskById);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateTaskSchema }),
  taskController.updateTask
);
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateTaskStatusSchema }),
  taskController.updateTaskStatus
);
router.delete('/:id', validate({ params: idParamSchema }), taskController.deleteTask);

// Task Comments
router.post(
  '/:id/comments',
  validate({ params: idParamSchema, body: createCommentSchema }),
  commentActivityController.addComment
);
router.get(
  '/:id/comments',
  validate({ params: idParamSchema, body: undefined, query: listCommentsQuerySchema }),
  commentActivityController.getComments
);

// Task Activity History (Read-only — immutable audit trail)
router.get(
  '/:id/activity',
  validate({ params: idParamSchema, query: listActivityQuerySchema }),
  commentActivityController.getActivity
);

export default router;