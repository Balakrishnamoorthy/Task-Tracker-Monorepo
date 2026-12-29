import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui/Button';
import styles from './Pagination.module.css';

export function Pagination({ page, totalPages, total, onPageChange }) {
  if (total === 0) return null;

  return (
    <nav className={styles.bar} aria-label="Task pagination">
      <span>
        Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total}{' '}
        {total === 1 ? 'task' : 'tasks'} total)
      </span>

      <div className={styles.controls}>
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} />
          <span>Previous</span>
        </Button>

        <span className={styles.pageInfo}>
          {page} / {totalPages}
        </span>

        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <ChevronRight size={16} />
        </Button>
      </div>
    </nav>
  );
}
