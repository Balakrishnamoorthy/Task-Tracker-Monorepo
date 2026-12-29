import { ArrowDownUp, Search, RotateCcw } from 'lucide-react';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../utils/formatters';
import { Button } from './ui/Button';
import styles from './TaskFilters.module.css';

export function TaskFilters({
  search,
  status,
  priority,
  sortBy,
  sortOrder,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onSortByChange,
  onToggleSortOrder,
  onReset,
}) {
  const hasActiveFilters = Boolean(search || status || priority || sortBy !== 'createdAt' || sortOrder !== 'desc');

  return (
    <section className={styles.toolbar} aria-label="Filter and search tasks">
      <div className={styles.searchWrap}>
        <Search size={16} className={styles.searchIcon} aria-hidden="true" />
        <label htmlFor="task-search" className="sr-only">
          Search tasks by title
        </label>
        <input
          id="task-search"
          type="search"
          className={styles.searchInput}
          placeholder="Search tasks by title..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className={styles.controls}>
        <select
          aria-label="Filter by status"
          className={styles.select}
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          className={styles.select}
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort tasks by"
          className={styles.select}
          value={sortBy}
          onChange={(e) => onSortByChange(e.target.value)}
        >
          <option value="createdAt">Sort: Created Date</option>
          <option value="dueDate">Sort: Due Date</option>
        </select>

        <Button
          variant="secondary"
          size="md"
          onClick={onToggleSortOrder}
          title={`Sort order: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
        >
          <ArrowDownUp size={15} />
          <span>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
        </Button>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={onReset} title="Reset filters">
            <RotateCcw size={14} />
            <span>Reset</span>
          </Button>
        )}
      </div>
    </section>
  );
}
