import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/regex.js';

function normalizeSteps(steps) {
  return steps.map((step, index) => ({
    order: step.order ?? index + 1,
    title: step.title,
    command: step.command || '',
    notes: step.notes || '',
  }));
}

export async function listRunbooks(filters = {}) {
  const query = {};

  if (filters.category) query.category = filters.category;
  if (filters.service) query.service = filters.service;

  if (filters.search) {
    const safePattern = new RegExp(escapeRegex(filters.search), 'i');
    query.$or = [
      { title: safePattern },
      { service: safePattern },
      { summary: safePattern },
      { tags: safePattern },
    ];
  }

  return Runbook.find(query).sort({ updatedAt: -1 });
}

export async function getRunbookById(id) {
  const runbook = await Runbook.findById(id);
  if (!runbook) {
    throw new AppError(404, 'RUNBOOK_NOT_FOUND', 'Runbook not found.');
  }
  return runbook;
}

export async function createRunbook(payload) {
  const normalized = {
    ...payload,
    steps: normalizeSteps(payload.steps),
  };
  return Runbook.create(normalized);
}

export async function updateRunbook(id, payload) {
  const updates = { ...payload };
  if (updates.steps) {
    updates.steps = normalizeSteps(updates.steps);
  }

  const updated = await Runbook.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new AppError(404, 'RUNBOOK_NOT_FOUND', 'Runbook not found.');
  }

  return updated;
}

export async function deleteRunbook(id) {
  const runbook = await Runbook.findById(id);
  if (!runbook) {
    throw new AppError(404, 'RUNBOOK_NOT_FOUND', 'Runbook not found.');
  }

  const linkedIncidents = await Incident.find({ linkedRunbook: id }).select('incidentKey');
  if (linkedIncidents.length > 0) {
    const keys = linkedIncidents.map((item) => item.incidentKey).join(', ');
    throw new AppError(
      409,
      'RUNBOOK_IN_USE',
      `Cannot delete runbook while it is linked to incidents (${keys}). Unlink it first.`
    );
  }

  await runbook.deleteOne();
  return runbook;
}
