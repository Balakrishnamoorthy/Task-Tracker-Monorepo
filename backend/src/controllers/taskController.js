import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import * as taskService from '../services/taskService.js';

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.user._id, req.body);
  return sendSuccess(res, 201, { task });
});

export const listTasks = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.user._id, req.query);
  return sendSuccess(res, 200, result);
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.user._id, req.params.id);
  return sendSuccess(res, 200, { task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user._id, req.params.id, req.body);
  return sendSuccess(res, 200, { task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.user._id, req.params.id);
  return sendSuccess(res, 200, { message: 'Task deleted successfully' });
});

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await taskService.getTaskSummary(req.user._id);
  return sendSuccess(res, 200, { summary });
});
