import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { SummaryCards } from '../components/SummaryCards';
import { TaskFilters } from '../components/TaskFilters';
import { TaskList } from '../components/TaskList';
import { Pagination } from '../components/Pagination';
import { TaskFormModal } from '../components/TaskFormModal';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import {
  createTaskRequest,
  deleteTaskRequest,
  getTaskSummaryRequest,
  getTasksRequest,
  updateTaskRequest,
} from '../services/taskService';
import { extractErrorMessage } from '../utils/formatters';
import styles from './DashboardPage.module.css';

export function DashboardPage() {
  const { user } = useAuth();

  const [summary, setSummary] = useState({ total: 0, todo: 0, in_progress: 0, completed: 0 });
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryLoaded, setSummaryLoaded] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState('');

  // Filters & sorting
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  // Modals & feedback
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deletingTask, setDeletingTask] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [successMessage, setSuccessMessage] = useState('');

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const data = await getTaskSummaryRequest();
      setSummary(data);
      setSummaryLoaded(true);
    } catch {
      // Keep previous summary if transient error
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    setTasksError('');
    try {
      const data = await getTasksRequest({
        search: debouncedSearch || undefined,
        status: status || undefined,
        priority: priority || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setTasks(data.tasks);
      setPagination(data.pagination);
    } catch (err) {
      setTasksError(extractErrorMessage(err, 'Failed to fetch tasks.'));
    } finally {
      setTasksLoading(false);
    }
  }, [debouncedSearch, status, priority, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => setSuccessMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  function openCreateModal() {
    setEditingTask(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(task) {
    setEditingTask(task);
    setFormError('');
    setFormOpen(true);
  }

  async function handleFormSubmit(payload) {
    setFormSubmitting(true);
    setFormError('');
    try {
      if (editingTask) {
        await updateTaskRequest(editingTask._id, payload);
        setSuccessMessage('Task updated successfully.');
      } else {
        await createTaskRequest(payload);
        setSuccessMessage('Task created successfully.');
        setPage(1);
      }
      setFormOpen(false);
      await Promise.all([fetchTasks(), fetchSummary()]);
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to save task.'));
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingTask) return;
    setDeleteSubmitting(true);
    setDeleteError('');
    try {
      await deleteTaskRequest(deletingTask._id);
      setDeletingTask(null);
      setSuccessMessage('Task deleted successfully.');
      if (tasks.length === 1 && page > 1) {
        setPage((p) => p - 1);
      }
      await Promise.all([fetchTasks(), fetchSummary()]);
    } catch (err) {
      setDeleteError(extractErrorMessage(err, 'Failed to delete task.'));
    } finally {
      setDeleteSubmitting(false);
    }
  }

  function handleResetFilters() {
    setSearch('');
    setStatus('');
    setPriority('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  }

  return (
    <DashboardLayout>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Good day, {user?.name?.split(' ')[0] || 'there'}</h1>
          <p className={styles.subtitle}>Track, prioritize, and complete your tasks.</p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus size={18} />
          <span>New Task</span>
        </Button>
      </div>

      {successMessage && (
        <div className={styles.banner} role="status">
          <span>{successMessage}</span>
        </div>
      )}

      <SummaryCards summary={summary} loading={summaryLoading && !summaryLoaded} />

      <TaskFilters
        search={search}
        status={status}
        priority={priority}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onStatusChange={(val) => {
          setStatus(val);
          setPage(1);
        }}
        onPriorityChange={(val) => {
          setPriority(val);
          setPage(1);
        }}
        onSortByChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        onToggleSortOrder={() => {
          setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
          setPage(1);
        }}
        onReset={handleResetFilters}
      />

      <TaskList
        tasks={tasks}
        loading={tasksLoading}
        error={tasksError}
        onRetry={fetchTasks}
        onEdit={openEditModal}
        onDelete={(task) => {
          setDeleteError('');
          setDeletingTask(task);
        }}
        onCreateNew={openCreateModal}
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        onPageChange={setPage}
      />

      <TaskFormModal
        isOpen={formOpen}
        task={editingTask}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        submitting={formSubmitting}
        error={formError}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deletingTask)}
        task={deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleteSubmitting}
        error={deleteError}
      />
    </DashboardLayout>
  );
}
