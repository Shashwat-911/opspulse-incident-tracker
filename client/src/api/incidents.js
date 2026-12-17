import { apiRequest, buildQueryString } from './client.js';

export async function fetchHealth() {
  return apiRequest('/api/health');
}

export async function fetchIncidents(filters = {}) {
  const qs = buildQueryString(filters);
  const res = await apiRequest(`/api/incidents${qs}`);
  return res.data;
}

export async function fetchIncidentAnalytics() {
  const res = await apiRequest('/api/incidents/analytics');
  return res.data;
}

export async function fetchIncidentById(id) {
  const res = await apiRequest(`/api/incidents/${id}`);
  return res.data;
}

export async function createIncident(payload) {
  const res = await apiRequest('/api/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateIncident(id, payload) {
  const res = await apiRequest(`/api/incidents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function addTimelineNote(id, payload) {
  const res = await apiRequest(`/api/incidents/${id}/timeline`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteIncident(id) {
  return apiRequest(`/api/incidents/${id}`, {
    method: 'DELETE',
  });
}
