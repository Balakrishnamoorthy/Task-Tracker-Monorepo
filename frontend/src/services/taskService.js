import api from './api';

export async function getTasksRequest(params) {
  const { data } = await api.get('/tasks', { params });
  return data.data;
}

export async function getTaskSummaryRequest() {
  const { data } = await api.get('/tasks/summary');
  return data.data.summary;
}

export async function createTaskRequest(payload) {
  const { data } = await api.post('/tasks', payload);
  return data.data.task;
}

export async function updateTaskRequest(id, payload) {
  const { data } = await api.put(`/tasks/${id}`, payload);
  return data.data.task;
}

export async function deleteTaskRequest(id) {
  const { data } = await api.delete(`/tasks/${id}`);
  return data.data;
}
