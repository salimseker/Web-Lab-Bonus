import { request } from './request.js';

// Builds "?status=todo&page=2" and leaves out empty values, because the API
// answers 400 to an empty "status=" or "course=".
function toQueryString(params) {
  const filled = Object.entries(params).filter(([, value]) => value !== undefined && value !== '');
  const query = new URLSearchParams(filled).toString();
  return query ? `?${query}` : '';
}

// Answers { items, page, limit, total }.
export function getTasks({ status, course, page, limit } = {}) {
  return request(`/tasks${toQueryString({ status, course, page, limit })}`);
}

export function createTask(task) {
  return request('/tasks', { method: 'POST', body: task });
}

export function updateTask(id, changes) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes });
}

export function deleteTask(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
