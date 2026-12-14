import { apiRequest, buildQueryString } from './client.js';

export async function fetchRunbooks(filters = {}) {
  const qs = buildQueryString(filters);
  const res = await apiRequest(`/api/runbooks${qs}`);
  return res.data;
}

export async function createRunbook(payload) {
  const res = await apiRequest('/api/runbooks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteRunbook(id) {
  return apiRequest(`/api/runbooks/${id}`, {
    method: 'DELETE',
  });
}
