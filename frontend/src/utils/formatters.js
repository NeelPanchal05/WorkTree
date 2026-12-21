export const PROJECT_STATUSES = ['Active', 'On Hold', 'Completed', 'Archived'];
export const TASK_STATUSES = ['Todo', 'In Progress', 'Review', 'Completed', 'Cancelled'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const USER_ROLES = ['Admin', 'Manager', 'Member'];

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

export const isOverdue = (dueDate, status) => {
  if (!dueDate || status === 'Completed' || status === 'Cancelled') return false;
  return new Date(dueDate) < new Date();
};

export const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';

export const STATUS_BADGE_MAP = {
  // Project statuses
  Active: 'emerald',
  'On Hold': 'amber',
  Archived: 'slate',
  // Task statuses
  Todo: 'slate',
  'In Progress': 'indigo',
  Review: 'purple',
  Completed: 'emerald',
  Cancelled: 'rose',
};

export const PRIORITY_BADGE_MAP = {
  Low: 'slate',
  Medium: 'blue',
  High: 'amber',
  Critical: 'rose',
};

export const ROLE_BADGE_MAP = {
  Admin: 'rose',
  Manager: 'indigo',
  Member: 'slate',
};

export const describeActivity = (activity) => {
  const actor = activity.actor?.name || 'Someone';
  const d = activity.details || {};

  switch (activity.action) {
    case 'TASK_CREATED':
      return `${actor} created this task (${d.priority || 'Medium'} priority)`;
    case 'TASK_ASSIGNED': {
      const toName = d.to?.name;
      const fromName = d.from?.name;
      if (!fromName && toName) return `${actor} assigned this task to ${toName}`;
      if (fromName && !toName) return `${actor} unassigned ${fromName}`;
      return `${actor} reassigned from ${fromName || 'Unassigned'} to ${toName || 'Unassigned'}`;
    }
    case 'STATUS_CHANGED':
      return `${actor} changed status from "${d.from}" to "${d.to}"`;
    case 'PRIORITY_CHANGED':
      return `${actor} changed priority from "${d.from}" to "${d.to}"`;
    case 'TASK_UPDATED':
      return `${actor} updated ${(d.updatedFields || []).join(', ') || 'task details'}`;
    case 'COMMENT_ADDED':
      return `${actor} added a comment`;
    default:
      return `${actor} performed ${activity.action}`;
  }
};