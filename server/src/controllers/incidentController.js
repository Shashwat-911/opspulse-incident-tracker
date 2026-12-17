import * as incidentService from '../services/incidentService.js';

export async function listIncidents(req, res) {
  const data = await incidentService.listIncidents(req.validated.query);
  res.json({ success: true, data });
}

export async function getIncidentAnalytics(req, res) {
  const analytics = await incidentService.getIncidentAnalytics();
  res.json({ success: true, data: analytics });
}

export async function getIncident(req, res) {
  const incident = await incidentService.getIncidentById(req.validated.params.id);
  res.json({ success: true, data: incident });
}

export async function createIncident(req, res) {
  const incident = await incidentService.createIncident(req.validated.body);
  res.status(201).json({ success: true, data: incident });
}

export async function updateIncident(req, res) {
  const incident = await incidentService.updateIncident(
    req.validated.params.id,
    req.validated.body
  );
  res.json({ success: true, data: incident });
}

export async function addTimelineEntry(req, res) {
  const incident = await incidentService.addTimelineEntry(
    req.validated.params.id,
    req.validated.body
  );
  res.status(201).json({ success: true, data: incident });
}

export async function deleteIncident(req, res) {
  await incidentService.deleteIncident(req.validated.params.id);
  res.json({ success: true, message: 'Incident deleted successfully.' });
}
