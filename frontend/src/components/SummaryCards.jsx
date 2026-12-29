import { CheckCircle2, CircleDashed, Clock, Layers } from 'lucide-react';
import styles from './SummaryCards.module.css';

const CARDS = [
  { key: 'total', label: 'Total Tasks', icon: Layers, tone: 'total' },
  { key: 'todo', label: 'To Do', icon: CircleDashed, tone: 'todo' },
  { key: 'in_progress', label: 'In Progress', icon: Clock, tone: 'in_progress' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, tone: 'completed' },
];

export function SummaryCards({ summary, loading }) {
  return (
    <section className={styles.grid} aria-label="Task summary">
      {CARDS.map(({ key, label, icon: Icon, tone }) => (
        <article key={key} className={styles.card}>
          <div>
            <p className={styles.label}>{label}</p>
            <p className={styles.value}>{loading ? '—' : summary?.[key] ?? 0}</p>
          </div>
          <div className={`${styles.iconBox} ${styles[tone]}`} aria-hidden="true">
            <Icon size={20} />
          </div>
        </article>
      ))}
    </section>
  );
}
