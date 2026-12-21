export const isAdmin = (user) => user?.role === 'Admin';
export const isManagerOrAdmin = (user) =>
  user?.role === 'Admin' || user?.role === 'Manager';

export const canCreateProject = (user) => isManagerOrAdmin(user);

export const canManageProject = (user, project) => {
  if (!user || !project) return false;
  if (user.role === 'Admin') return true;
  const ownerId = project.owner?._id || project.owner;
  return user.role === 'Manager' && String(ownerId) === String(user._id);
};

export const canEditTask = (user, task) => {
  if (!user || !task) return false;
  if (user.role === 'Admin' || user.role === 'Manager') return true;
  const assigneeId = task.assignedTo?._id || task.assignedTo;
  const creatorId = task.createdBy?._id || task.createdBy;
  return (
    String(assigneeId) === String(user._id) ||
    String(creatorId) === String(user._id)
  );
};

export const canDeleteTask = (user, task) => {
  if (!user || !task) return false;
  if (user.role === 'Admin' || user.role === 'Manager') return true;
  const creatorId = task.createdBy?._id || task.createdBy;
  return String(creatorId) === String(user._id);
};

export const canReassignTask = (user) => isManagerOrAdmin(user);