import mongoose from 'mongoose';
import { ROLES } from '../constants/roles.js';
import {
  PROJECT_STATUS,
  PROJECT_STATUS_VALUES,
  TASK_PRIORITY_VALUES,
  TASK_STATUS,
  TASK_STATUS_VALUES,
} from '../constants/taskEnums.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';

const OPEN_STATUSES = [
  TASK_STATUS.TODO,
  TASK_STATUS.IN_PROGRESS,
  TASK_STATUS.REVIEW,
];

const buildInitializedCounts = (keys, rows = []) => {
  const counts = {};
  for (const key of keys) {
    counts[key] = 0;
  }
  for (const row of rows) {
    if (row._id && Object.prototype.hasOwnProperty.call(counts, row._id)) {
      counts[row._id] = row.count;
    }
  }
  return counts;
};

export const getDashboardSummary = async (actingUser) => {
  const userId = new mongoose.Types.ObjectId(actingUser._id);
  const isAdmin = actingUser.role === ROLES.ADMIN;
  const isManagerOrAdmin =
    actingUser.role === ROLES.ADMIN || actingUser.role === ROLES.MANAGER;
  const now = new Date();

  // 1. Determine role-scoped accessible projects
  const projectFilter = isAdmin
    ? {}
    : { $or: [{ owner: userId }, { members: userId }] };

  const accessibleProjects = await Project.find(projectFilter)
    .select('_id name status owner members dueDate updatedAt')
    .sort({ updatedAt: -1 })
    .lean();

  const projectIds = accessibleProjects.map((p) => p._id);
  const totalProjects = accessibleProjects.length;
  const activeProjects = accessibleProjects.filter(
    (p) => p.status === PROJECT_STATUS.ACTIVE
  ).length;

  // Empty-workspace fast path
  if (projectIds.length === 0) {
    const emptyTeamSummary = isManagerOrAdmin
      ? {
          totalMembers: isAdmin ? await User.countDocuments({ isActive: true }) : 1,
          unassignedOpenTasks: 0,
          projectsByStatus: buildInitializedCounts(PROJECT_STATUS_VALUES),
          workloadByMember: [],
        }
      : null;

    return {
      summary: {
        totalProjects: 0,
        activeProjects: 0,
        totalTasks: 0,
        myOpenTasks: 0,
        overdueTasks: 0,
        myOverdueTasks: 0,
        completionRate: 0,
      },
      tasksByStatus: buildInitializedCounts(TASK_STATUS_VALUES),
      tasksByPriority: buildInitializedCounts(TASK_PRIORITY_VALUES),
      upcomingDueTasks: [],
      recentProjects: [],
      teamSummary: emptyTeamSummary,
    };
  }

  // 2. Run a single $facet aggregation across all accessible tasks
  const taskMatch = isAdmin ? {} : { projectId: { $in: projectIds } };

  const [facetResult] = await Task.aggregate([
    { $match: taskMatch },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalTasks: { $sum: 1 },
              completedTasks: {
                $sum: {
                  $cond: [{ $eq: ['$status', TASK_STATUS.COMPLETED] }, 1, 0],
                },
              },
              myOpenTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$assignedTo', userId] },
                        { $in: ['$status', OPEN_STATUSES] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              overdueTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', now] },
                        { $in: ['$status', OPEN_STATUSES] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              myOverdueTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$assignedTo', userId] },
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', now] },
                        { $in: ['$status', OPEN_STATUSES] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              unassignedOpenTasks: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$assignedTo', null] },
                        { $in: ['$status', OPEN_STATUSES] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        byProject: [
          {
            $group: {
              _id: '$projectId',
              total: { $sum: 1 },
              completed: {
                $sum: {
                  $cond: [{ $eq: ['$status', TASK_STATUS.COMPLETED] }, 1, 0],
                },
              },
            },
          },
        ],
        ...(isManagerOrAdmin
          ? {
              byAssignee: [
                { $match: { assignedTo: { $ne: null } } },
                {
                  $group: {
                    _id: '$assignedTo',
                    openTasks: {
                      $sum: {
                        $cond: [{ $in: ['$status', OPEN_STATUSES] }, 1, 0],
                      },
                    },
                    overdueTasks: {
                      $sum: {
                        $cond: [
                          {
                            $and: [
                              { $ne: ['$dueDate', null] },
                              { $lt: ['$dueDate', now] },
                              { $in: ['$status', OPEN_STATUSES] },
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                    completedTasks: {
                      $sum: {
                        $cond: [{ $eq: ['$status', TASK_STATUS.COMPLETED] }, 1, 0],
                      },
                    },
                    totalTasks: { $sum: 1 },
                  },
                },
                { $sort: { openTasks: -1, overdueTasks: -1 } },
                { $limit: 8 },
              ],
            }
          : {}),
      },
    },
  ]);

  const totals = facetResult?.totals?.[0] || {
    totalTasks: 0,
    completedTasks: 0,
    myOpenTasks: 0,
    overdueTasks: 0,
    myOverdueTasks: 0,
    unassignedOpenTasks: 0,
  };

  const completionRate =
    totals.totalTasks > 0
      ? Math.round((totals.completedTasks / totals.totalTasks) * 100)
      : 0;

  const tasksByStatus = buildInitializedCounts(
    TASK_STATUS_VALUES,
    facetResult?.byStatus
  );
  const tasksByPriority = buildInitializedCounts(
    TASK_PRIORITY_VALUES,
    facetResult?.byPriority
  );

  // 3. Fetch user's upcoming due tasks (open tasks assigned to them, soonest due first)
  const upcomingDueTasks = await Task.find({
    projectId: { $in: projectIds },
    assignedTo: userId,
    status: { $in: OPEN_STATUSES },
    dueDate: { $ne: null },
  })
    .select('title priority status dueDate projectId')
    .populate('projectId', 'name status')
    .sort({ dueDate: 1 })
    .limit(6)
    .lean();

  // 4. Build top 4 recent projects with progress stats
  const projectStatsMap = new Map(
    (facetResult?.byProject || []).map((row) => [
      String(row._id),
      { total: row.total, completed: row.completed },
    ])
  );

  const recentProjects = accessibleProjects.slice(0, 4).map((p) => ({
    _id: p._id,
    name: p.name,
    status: p.status,
    dueDate: p.dueDate,
    memberCount: (p.members || []).length,
    taskStats: projectStatsMap.get(String(p._id)) || { total: 0, completed: 0 },
  }));

  // 5. Build Team-Level Summary strictly for Managers & Admins
  let teamSummary = null;
  if (isManagerOrAdmin) {
    const assigneeRows = facetResult?.byAssignee || [];
    const assigneeIds = assigneeRows.map((row) => row._id);

    const [assigneeUsers, totalMembers] = await Promise.all([
      assigneeIds.length > 0
        ? User.find({ _id: { $in: assigneeIds } })
            .select('name email role avatar')
            .lean()
        : [],
      isAdmin
        ? User.countDocuments({ isActive: true })
        : Promise.resolve(
            new Set(
              accessibleProjects.flatMap((p) => [
                String(p.owner),
                ...(p.members || []).map(String),
              ])
            ).size
          ),
    ]);

    const userMap = new Map(assigneeUsers.map((u) => [String(u._id), u]));

    const workloadByMember = assigneeRows
      .map((row) => {
        const userInfo = userMap.get(String(row._id));
        if (!userInfo) return null;
        return {
          user: userInfo,
          openTasks: row.openTasks,
          overdueTasks: row.overdueTasks,
          completedTasks: row.completedTasks,
          totalTasks: row.totalTasks,
        };
      })
      .filter(Boolean);

    const projectStatusCounts = buildInitializedCounts(PROJECT_STATUS_VALUES);
    for (const p of accessibleProjects) {
      if (Object.prototype.hasOwnProperty.call(projectStatusCounts, p.status)) {
        projectStatusCounts[p.status] += 1;
      }
    }

    teamSummary = {
      totalMembers,
      unassignedOpenTasks: totals.unassignedOpenTasks,
      projectsByStatus: projectStatusCounts,
      workloadByMember,
    };
  }

  return {
    summary: {
      totalProjects,
      activeProjects,
      totalTasks: totals.totalTasks,
      myOpenTasks: totals.myOpenTasks,
      overdueTasks: totals.overdueTasks,
      myOverdueTasks: totals.myOverdueTasks,
      completionRate,
    },
    tasksByStatus,
    tasksByPriority,
    upcomingDueTasks,
    recentProjects,
    teamSummary,
  };
};