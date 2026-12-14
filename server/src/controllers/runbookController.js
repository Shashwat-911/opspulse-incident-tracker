import * as runbookService from '../services/runbookService.js';

export async function listRunbooks(req, res) {
  const runbooks = await runbookService.listRunbooks(req.validated.query);
  res.json({ success: true, data: runbooks });
}

export async function getRunbook(req, res) {
  const runbook = await runbookService.getRunbookById(req.validated.params.id);
  res.json({ success: true, data: runbook });
}

export async function createRunbook(req, res) {
  const runbook = await runbookService.createRunbook(req.validated.body);
  res.status(201).json({ success: true, data: runbook });
}

export async function updateRunbook(req, res) {
  const runbook = await runbookService.updateRunbook(
    req.validated.params.id,
    req.validated.body
  );
  res.json({ success: true, data: runbook });
}

export async function deleteRunbook(req, res) {
  await runbookService.deleteRunbook(req.validated.params.id);
  res.json({ success: true, message: 'Runbook deleted successfully.' });
}
