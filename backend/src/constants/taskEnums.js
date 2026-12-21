export const PROJECT_STATUS = Object.freeze({
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
});

export const PROJECT_STATUS_VALUES = Object.values(PROJECT_STATUS);

export const TASK_STATUS = Object.freeze({
  TODO: 'Todo',
  IN_PROGRESS: 'In Progress',
  REVIEW: 'Review',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
});

export const TASK_STATUS_VALUES = Object.values(TASK_STATUS);

export const TASK_PRIORITY = Object.freeze({
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
});

export const TASK_PRIORITY_VALUES = Object.values(TASK_PRIORITY);

export const ACTIVITY_ACTION = Object.freeze({
  TASK_CREATED: 'TASK_CREATED',
  TASK_ASSIGNED: 'TASK_ASSIGNED',
  STATUS_CHANGED: 'STATUS_CHANGED',
  PRIORITY_CHANGED: 'PRIORITY_CHANGED',
  TASK_UPDATED: 'TASK_UPDATED',
  COMMENT_ADDED: 'COMMENT_ADDED',
});

export const ACTIVITY_ACTION_VALUES = Object.values(ACTIVITY_ACTION);