import { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/formatters';
import { Button, Card } from '../common/UI';

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Created Date' },
  { value: 'dueDate', label: 'Due Date' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
  { value: 'title', label: 'Title' },
  { value: 'updatedAt', label: 'Last Updated' },
];

export default function TaskFilters({
  searchInput,
  onSearchInputChange,
  filters,
  onFilterChange,
  onReset,
  projects = [],
  assignees = [],
  activeFilterCount = 0,
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  return (
    <Card className="p-4 space-y-3">
      {/* Top Row: Always-visible Search + Mobile Filter Toggle */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Search by title, description, or label..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMobileExpanded((v) => !v)}
            className="flex-1 justify-between"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters &amp; Sort
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </span>
            {mobileExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </Button>

          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Collapsible on Mobile, Always Visible on md+ */}
      <div className={`${mobileExpanded ? 'block' : 'hidden'} md:block space-y-3`}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filters.projectId}
            onChange={(e) => onFilterChange('projectId', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label="Filter by project"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) => onFilterChange('priority', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label="Filter by priority"
          >
            <option value="">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={filters.assignedTo}
            onChange={(e) => onFilterChange('assignedTo', e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label="Filter by assignee"
          >
            <option value="">All Assignees</option>
            <option value="me">Assigned to Me</option>
            <option value="unassigned">Unassigned</option>
            {assignees.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input
            type="date"
            value={filters.dueAfter}
            onChange={(e) => onFilterChange('dueAfter', e.target.value)}
            title="Due date from"
            aria-label="Due date from"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />

          <input
            type="date"
            value={filters.dueBefore}
            onChange={(e) => onFilterChange('dueBefore', e.target.value)}
            title="Due date until"
            aria-label="Due date until"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />

          <input
            type="text"
            value={filters.label}
            onChange={(e) => onFilterChange('label', e.target.value)}
            placeholder="Filter by label..."
            aria-label="Filter by label"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />

          <div className="flex gap-1.5 sm:col-span-2">
            <select
              value={filters.sortBy}
              onChange={(e) => onFilterChange('sortBy', e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              aria-label="Sort field"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                onFilterChange('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              title={`Sort direction: ${filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {filters.sortOrder === 'asc' ? 'ASC' : 'DESC'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filters.overdue === 'true'}
              onChange={(e) =>
                onFilterChange('overdue', e.target.checked ? 'true' : '')
              }
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span>Show overdue tasks only</span>
          </label>

          {activeFilterCount > 0 && (
            <div className="hidden md:flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <SlidersHorizontal className="h-3 w-3" />
                {activeFilterCount} active filter{activeFilterCount === 1 ? '' : 's'}
              </span>
              <Button variant="ghost" size="sm" onClick={onReset}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}