import { useEffect, useState } from 'react';
import { PRIORITY_OPTIONS, STATUS_OPTIONS, toInputDateValue } from '../utils/formatters';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import styles from './TaskFormModal.module.css';

export function TaskFormModal({ isOpen, task, onClose, onSubmit, submitting, error }) {
  const isEdit = Boolean(task);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || 'todo');
      setPriority(task.priority || 'medium');
      setDueDate(toInputDateValue(task.dueDate));
    } else {
      setTitle('');
      setDescription('');
      setStatus('todo');
      setPriority('medium');
      setDueDate('');
    }
  }, [isOpen, task]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate: dueDate || null,
    });
  }

  return (
    <Modal isOpen={isOpen} title={isEdit ? 'Edit Task' : 'Create New Task'} onClose={onClose}>
      <form className={styles.form} onSubmit={handleSubmit}>
        {error && (
          <div className={styles.errorAlert} role="alert">
            {error}
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor="task-title" className={styles.label}>
            Title *
          </label>
          <input
            id="task-title"
            type="text"
            required
            maxLength={150}
            className={styles.control}
            placeholder="e.g., Finalize Q1 roadmap"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="task-desc" className={styles.label}>
            Description
          </label>
          <textarea
            id="task-desc"
            maxLength={2000}
            className={`${styles.control} ${styles.textarea}`}
            placeholder="Add context, acceptance criteria, or notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="task-status" className={styles.label}>
              Status
            </label>
            <select
              id="task-status"
              className={styles.control}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="task-priority" className={styles.label}>
              Priority
            </label>
            <select
              id="task-priority"
              className={styles.control}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="task-due" className={styles.label}>
            Due Date
          </label>
          <input
            id="task-due"
            type="date"
            className={styles.control}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
