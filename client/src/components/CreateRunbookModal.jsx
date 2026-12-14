import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { createRunbook } from '../api/runbooks.js';
import { RUNBOOK_CATEGORIES, SEVERITIES } from '../constants/options.js';

export function CreateRunbookModal({ onClose, onCreated, onNotify }) {
  const [form, setForm] = useState({
    title: '',
    service: '',
    category: 'compute',
    severityDefault: 'SEV2',
    summary: '',
    tagsText: '',
  });
  const [steps, setSteps] = useState([
    { title: '', command: '', notes: '' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function updateStep(index, field, value) {
    setSteps((prev) =>
      prev.map((step, i) => (i === index ? { ...step, [field]: value } : step))
    );
  }

  function addStep() {
    setSteps((prev) => [...prev, { title: '', command: '', notes: '' }]);
  }

  function removeStep(index) {
    if (steps.length === 1) return;
    setSteps((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const validSteps = steps
      .filter((s) => s.title.trim().length > 0)
      .map((s, idx) => ({
        order: idx + 1,
        title: s.title.trim(),
        command: s.command.trim(),
        notes: s.notes.trim(),
      }));

    if (validSteps.length === 0) {
      setError('Add at least one remediation step with a title.');
      return;
    }

    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const created = await createRunbook({
        title: form.title,
        service: form.service,
        category: form.category,
        severityDefault: form.severityDefault,
        summary: form.summary,
        tags,
        steps: validSteps,
      });
      onNotify(`Created runbook "${created.title}"`);
      onCreated(created);
      onClose();
    } catch (err) {
      const detailMsg = err.details?.length
        ? err.details.map((d) => `${d.field}: ${d.message}`).join(' • ')
        : '';
      setError(detailMsg || err.message || 'Failed to create runbook.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Runbook">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">New Operational Runbook</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="rb-title">Runbook Title *</label>
            <input
              id="rb-title"
              name="title"
              className="input"
              placeholder="e.g., Redis Memory Pressure Mitigation"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rb-service">Service *</label>
              <input
                id="rb-service"
                name="service"
                className="input"
                placeholder="e.g., session-cache"
                value={form.service}
                onChange={handleChange}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="rb-category">Category</label>
              <select
                id="rb-category"
                name="category"
                className="select"
                value={form.category}
                onChange={handleChange}
              >
                {RUNBOOK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rb-sev">Default Severity</label>
              <select
                id="rb-sev"
                name="severityDefault"
                className="select"
                value={form.severityDefault}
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
              <label htmlFor="rb-tags">Tags (comma-separated)</label>
              <input
                id="rb-tags"
                name="tags"
                className="input"
                placeholder="redis, memory, failover"
                value={form.tagsText}
                onChange={(e) => setForm((prev) => ({ ...prev, tagsText: e.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="rb-summary">Summary *</label>
            <textarea
              id="rb-summary"
              name="summary"
              className="textarea"
              rows={3}
              placeholder="When to use this runbook and expected outcome..."
              value={form.summary}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Remediation Steps *</label>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addStep}>
                <Plus size={14} /> Add Step
              </button>
            </div>

            {steps.map((step, index) => (
              <div key={index} className="step-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <strong style={{ fontSize: '0.82rem' }}>Step {index + 1}</strong>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removeStep(index)}
                      aria-label={`Remove step ${index + 1}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <input
                  className="input"
                  placeholder="Step title (e.g., Check pod restart count)"
                  value={step.title}
                  onChange={(e) => updateStep(index, 'title', e.target.value)}
                  style={{ marginBottom: '0.45rem' }}
                  required
                />
                <input
                  className="input mono"
                  placeholder="CLI command (optional)"
                  value={step.command}
                  onChange={(e) => updateStep(index, 'command', e.target.value)}
                  style={{ marginBottom: '0.45rem', fontSize: '0.82rem' }}
                />
                <input
                  className="input"
                  placeholder="Notes / verification criteria (optional)"
                  value={step.notes}
                  onChange={(e) => updateStep(index, 'notes', e.target.value)}
                />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Create Runbook'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
