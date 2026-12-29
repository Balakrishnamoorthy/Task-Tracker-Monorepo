import mongoose from 'mongoose';
import Task from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Create a new task owned by userId.
 */
export async function createTask(userId, data) {
  const task = await Task.create({
    title: data.title,
    description: data.description,
    status: data.status,
    priority: data.priority,
    dueDate: data.dueDate ?? null,
    user: userId,
  });
  return task.toJSON();
}

/**
 * List tasks for a specific owner with search, filters, sorting, and pagination.
 */
export async function listTasks(userId, query) {
  const { search, status, priority, sortBy, sortOrder, page, limit } = query;

  const filter = { user: userId };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: direction, _id: direction };
  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Task.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    tasks: tasks.map(({ __v, ...rest }) => rest),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

/**
 * Retrieve a single task scoped by owner.
 */
export async function getTaskById(userId, taskId) {
  const task = await Task.findOne({ _id: taskId, user: userId }).lean();
  if (!task) {
    throw new ApiError(404, 'TASK_NOT_FOUND', 'Task not found');
  }
  const { __v, ...rest } = task;
  return rest;
}

/**
 * Update a task scoped by owner.
 */
export async function updateTask(userId, taskId, updates) {
  const task = await Task.findOneAndUpdate(
    { _id: taskId, user: userId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!task) {
    throw new ApiError(404, 'TASK_NOT_FOUND', 'Task not found');
  }
  return task.toJSON();
}

/**
 * Delete a task scoped by owner.
 */
export async function deleteTask(userId, taskId) {
  const task = await Task.findOneAndDelete({ _id: taskId, user: userId });
  if (!task) {
    throw new ApiError(404, 'TASK_NOT_FOUND', 'Task not found');
  }
}

/**
 * Aggregate task counts grouped by status for the authenticated user.
 */
export async function getTaskSummary(userId) {
  const ownerId = new mongoose.Types.ObjectId(userId);

  const grouped = await Task.aggregate([
    { $match: { user: ownerId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const summary = {
    total: 0,
    todo: 0,
    in_progress: 0,
    completed: 0,
  };

  for (const item of grouped) {
    if (Object.prototype.hasOwnProperty.call(summary, item._id)) {
      summary[item._id] = item.count;
    }
    summary.total += item.count;
  }

  return summary;
}
