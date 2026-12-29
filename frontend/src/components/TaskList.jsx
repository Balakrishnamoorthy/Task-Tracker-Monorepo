import { AlertCircle, Calendar, ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatDate, formatPriorityLabel, formatStatusLabel } from '../utils/formatters';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import styles from './TaskList.module.css';

export function TaskList({ tasks, loading, error, onRetry, onEdit, onDelete, onCreateNew }) {
  if (loading) {
    return (
      <div className={styles.stateBox} role="status" aria-live="polite">
        <p className={styles.stateTitle}>Loading tasks...</p>
        <p className={styles.stateText}>Fetching your latest tasks from the server.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${styles.stateBox} ${styles.errorBox}`} role="alert">
        <AlertCircle size={28} color="var(--color-danger)" />
        <p className={styles.stateTitle}>Unable to load tasks</p>
        <p className={styles.stateText}>{error}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <div className={styles.stateBox}>
        <ClipboardList size={32} color="var(--color-text-muted)" />
        <p className={styles.stateTitle}>No tasks found</p>
        <p className={styles.stateText}>
          Create a new task or adjust your search and filter criteria.
        </p>
        <Button size="sm" onClick={onCreateNew}>
          <Plus size={16} />
          <span>New Task</span>
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {tasks.map((task) => (
        <article key={task._id} className={styles.card}>
          <div className={styles.content}>
            <div className={styles.titleRow}>
              <h3 className={styles.title}>{task.title}</h3>
              <Badge variant={task.status} showDot>
                {formatStatusLabel(task.status)}
              </Badge>
              <Badge variant={task.priority}>
                {formatPriorityLabel(task.priority)} Priority
              </Badge>
            </div>

            {task.description && <p className={styles.description}>{task.description}</p>}

            <div className={styles.meta}>
              <span className={styles.dueDate}>
                <Calendar size={14} aria-hidden="true" />
                <span>Due: {formatDate(task.dueDate)}</span>
              </span>
            </div>
          </div>

          <div className={styles.actions}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(task)}
              aria-label={`Edit ${task.title}`}
            >
              <Pencil size={15} />
              <span>Edit</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(task)}
              aria-label={`Delete ${task.title}`}
            >
              <Trash2 size={15} color="var(--color-danger)" />
              <span style={{ color: 'var(--color-danger)' }}>Delete</span>
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
