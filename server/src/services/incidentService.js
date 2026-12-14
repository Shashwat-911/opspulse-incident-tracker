import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { getNextSequence } from '../models/Counter.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/regex.js';

const RUNBOOK_POPULATE_FIELDS = 'title service category severityDefault summary steps';

async function verifyRunbookExists(runbookId) {
  if (!runbookId) return null;
  const runbook = await Runbook.findById(runbookId).select('_id title');
  if (!runbook) {
    throw new AppError(404, 'RUNBOOK_NOT_FOUND', 'Linked runbook does not exist.');
  }
  return runbook;
}

function formatIncidentKey(seq) {
  return `INC-${String(seq).padStart(3, '0')}`;
}

export async function listIncidents(filters = {}) {
  const query = {};

  if (filters.status) query.status = filters.status;
  if (filters.severity) query.severity = filters.severity;
  if (filters.environment) query.environment = filters.environment;
  if (filters.service) query.service = filters.service;

  if (filters.search) {
    const safePattern = new RegExp(escapeRegex(filters.search), 'i');
    query.$or = [
      { incidentKey: safePattern },
      { title: safePattern },
      { service: safePattern },
      { assignee: safePattern },
    ];
  }

  const [items, allCounts] = await Promise.all([
    Incident.find(query)
      .populate('linkedRunbook', RUNBOOK_POPULATE_FIELDS)
      .sort({ createdAt: -1 }),
    Incident.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
          investigating: {
            $sum: { $cond: [{ $eq: ['$status', 'investigating'] }, 1, 0] },
          },
          mitigated: { $sum: { $cond: [{ $eq: ['$status', 'mitigated'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          criticalActive: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $in: ['$severity', ['SEV1', 'SEV2']] },
                    { $ne: ['$status', 'resolved'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const summary = allCounts[0] || {
    total: 0,
    open: 0,
    investigating: 0,
    mitigated: 0,
    resolved: 0,
    criticalActive: 0,
  };
  delete summary._id;

  return { items, summary };
}

export async function getIncidentById(id) {
  const incident = await Incident.findById(id).populate(
    'linkedRunbook',
    RUNBOOK_POPULATE_FIELDS
  );
  if (!incident) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
  }
  return incident;
}

export async function createIncident(payload) {
  const verifiedRunbook = await verifyRunbookExists(payload.linkedRunbook);
  const seq = await getNextSequence('incident');
  const incidentKey = formatIncidentKey(seq);

  const initialTimeline = [
    {
      eventType: 'created',
      author: payload.actor,
      message: `Incident ${incidentKey} opened for ${payload.service} (${payload.severity}, ${payload.environment}).`,
    },
  ];

  if (verifiedRunbook) {
    initialTimeline.push({
      eventType: 'runbook_linked',
      author: payload.actor,
      message: `Linked runbook "${verifiedRunbook.title}".`,
    });
  }

  const created = await Incident.create({
    incidentKey,
    title: payload.title,
    description: payload.description,
    service: payload.service,
    environment: payload.environment,
    severity: payload.severity,
    status: 'open',
    assignee: payload.assignee,
    linkedRunbook: payload.linkedRunbook,
    timeline: initialTimeline,
  });

  return created.populate('linkedRunbook', RUNBOOK_POPULATE_FIELDS);
}

export async function updateIncident(id, payload) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
  }

  const actor = payload.actor || 'On-Call Engineer';
  const previousStatus = incident.status;
  const previousRunbookId = incident.linkedRunbook?.toString() || null;

  if (payload.linkedRunbook !== undefined && payload.linkedRunbook !== null) {
    const verifiedRunbook = await verifyRunbookExists(payload.linkedRunbook);
    if (previousRunbookId !== payload.linkedRunbook) {
      incident.timeline.push({
        eventType: 'runbook_linked',
        author: actor,
        message: `Linked runbook "${verifiedRunbook.title}".`,
      });
    }
    incident.linkedRunbook = payload.linkedRunbook;
  } else if (payload.linkedRunbook === null && previousRunbookId !== null) {
    incident.linkedRunbook = null;
    incident.timeline.push({
      eventType: 'runbook_linked',
      author: actor,
      message: 'Unlinked runbook from incident.',
    });
  }

  const scalarFields = ['title', 'description', 'service', 'environment', 'severity', 'assignee'];
  for (const field of scalarFields) {
    if (payload[field] !== undefined) {
      incident[field] = payload[field];
    }
  }

  if (payload.status !== undefined && payload.status !== previousStatus) {
    incident.status = payload.status;
    incident.resolvedAt = payload.status === 'resolved' ? new Date() : null;

    const noteSuffix = payload.statusNote ? ` — ${payload.statusNote}` : '';
    incident.timeline.push({
      eventType: 'status_change',
      author: actor,
      message: `Status changed from ${previousStatus} to ${payload.status}${noteSuffix}.`,
    });
  }

  await incident.save();
  return incident.populate('linkedRunbook', RUNBOOK_POPULATE_FIELDS);
}

export async function addTimelineEntry(id, entry) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
  }

  incident.timeline.push({
    eventType: 'note',
    author: entry.author,
    message: entry.message,
  });

  await incident.save();
  return incident.populate('linkedRunbook', RUNBOOK_POPULATE_FIELDS);
}

export async function deleteIncident(id) {
  const deleted = await Incident.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
  }
  return deleted;
}
