import { RotateCcw } from 'lucide-react';
import {
  CAMPUS_BUILDINGS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../utils/constants';

export default function FilterPanel({ filters, onChange, onReset, showBuilding = true }) {
  const selectClass =
    'w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500';

  const hasActiveFilters =
    filters.status || filters.category || filters.priority || filters.building;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Status
          </label>
          <select
            value={filters.status || ''}
            onChange={(e) => onChange({ ...filters, status: e.target.value, page: 1 })}
            className={selectClass}
          >
            <option value="">All statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Category
          </label>
          <select
            value={filters.category || ''}
            onChange={(e) => onChange({ ...filters, category: e.target.value, page: 1 })}
            className={selectClass}
          >
            <option value="">All categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Priority
          </label>
          <select
            value={filters.priority || ''}
            onChange={(e) => onChange({ ...filters, priority: e.target.value, page: 1 })}
            className={selectClass}
          >
            <option value="">All priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {showBuilding && (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Building
            </label>
            <select
              value={filters.building || ''}
              onChange={(e) => onChange({ ...filters, building: e.target.value, page: 1 })}
              className={selectClass}
            >
              <option value="">All buildings</option>
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Sort
            </label>
            <select
              value={filters.sort || 'newest'}
              onChange={(e) => onChange({ ...filters, sort: e.target.value, page: 1 })}
              className={selectClass}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="most_upvoted">Most upvoted</option>
              <option value="priority">Highest priority</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              title="Reset filters"
              className="mt-5 p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-navy-900 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
