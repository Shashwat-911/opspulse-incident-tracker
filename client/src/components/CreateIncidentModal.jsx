import { X } from 'lucide-react';
import { useState } from 'react';
import { createIncident } from '../api/incidents.js';
import { ENVIRONMENTS, SEVERITIES } from '../constants/options.js';

export function CreateIncidentModal({ runbooks, onClose, onCreated, onNotify }) {
  const [form, setForm] = useState({
    title: '',
    service: '',
    environment: 'production',
    severity: 'SEV2',
    assignee: '',
    linkedRunbook: '',
    description: '',
    actor: 'Shashwat Yadav',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 5) {
      setError('Incident title must be at least 5 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (form.service.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createIncident({
        ...form,
        actor: form.actor.trim() || 'On-Call Engineer',
        linkedRunbook: form.linkedRunbook || null,
      });
      onNotify(`Created ${created.incidentKey}: ${created.title}`);
      onCreated(created);
      onClose();
    } catch (err) {
      const detailMsg = err.details?.length
        ? err.details.map((d) => `${d.field}: ${d.message}`).join(' • ')
        : '';
      setError(detailMsg || err.message || 'Failed to create incident.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Incident">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">Report New Incident</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="inc-title">Title *</label>
            <input
              id="inc-title"
              name="title"
              className="input"
              placeholder="e.g., Elevated 502 errors on checkout-api"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="inc-service">Affected Service *</label>
              <input
                id="inc-service"
                name="service"
                className="input"
                placeholder="e.g., checkout-api"
                value={form.service}
                onChange={handleChange}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="inc-env">Environment</label>
              <select
                id="inc-env"
                name="environment"
                className="select"
                value={form.environment}
                onChange={handleChange}
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="inc-severity">Severity</label>
              <select
                id="inc-severity"
                name="severity"
                className="select"
                value={form.severity}
                onChange={handleChange}
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="inc-assignee">Assignee</label>
              <input
                id="inc-assignee"
                name="assignee"
                className="input"
                placeholder="Leave blank for Unassigned"
                value={form.assignee}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="inc-runbook">Link Runbook (Optional)</label>
            <select
              id="inc-runbook"
              name="linkedRunbook"
              className="select"
              value={form.linkedRunbook}
              onChange={handleChange}
            >
              <option value="">None linked yet</option>
              {runbooks.map((rb) => (
                <option key={rb._id} value={rb._id}>
                  {rb.title} ({rb.service})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="inc-description">Impact & Symptoms *</label>
            <textarea
              id="inc-description"
              name="description"
              className="textarea"
              rows={4}
              placeholder="Describe symptoms, blast radius, alerts triggered, and initial telemetry..."
              value={form.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="inc-actor">Reported By</label>
            <input
              id="inc-actor"
              name="actor"
              className="input"
              value={form.actor}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
