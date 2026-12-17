import { ArrowLeft, BookOpen, Check, Copy, FileText, Send, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addTimelineNote,
  deleteIncident,
  fetchIncidentById,
  updateIncident,
} from '../api/incidents.js';
import { fetchRunbooks } from '../api/runbooks.js';
import { EnvironmentBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import { PostmortemModal } from '../components/PostmortemModal.jsx';
import { INCIDENT_STATUSES, formatTimestamp } from '../constants/options.js';

export function IncidentDetailPage({ onNotify }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [runbooks, setRunbooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actor, setActor] = useState('Shashwat Yadav');
  const [statusNote, setStatusNote] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [assigneeInput, setAssigneeInput] = useState('');
  const [selectedRunbookId, setSelectedRunbookId] = useState('');
  const [copiedCmd, setCopiedCmd] = useState('');
  const [showPostmortem, setShowPostmortem] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [inc, rbs] = await Promise.all([fetchIncidentById(id), fetchRunbooks()]);
      setIncident(inc);
      setRunbooks(rbs || []);
      setAssigneeInput(inc.assignee || 'Unassigned');
      setSelectedRunbookId(inc.linkedRunbook?._id || '');
    } catch (err) {
      setError(err.message || 'Unable to load incident.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  async function handleStatusChange(nextStatus) {
    if (!incident || nextStatus === incident.status) return;
    setBusy(true);
    try {
      const updated = await updateIncident(incident._id, {
        status: nextStatus,
        actor: actor.trim() || 'On-Call Engineer',
        statusNote: statusNote.trim() || undefined,
      });
      setIncident(updated);
      setStatusNote('');
      onNotify(`Moved ${updated.incidentKey} to ${nextStatus}`);
    } catch (err) {
      onNotify(err.message || 'Failed to update status', true);
    } finally {
      setBusy(false);
    }
  }

  async function handleMetadataSave(e) {
    e.preventDefault();
    if (!incident) return;
    setBusy(true);
    try {
      const updated = await updateIncident(incident._id, {
        assignee: assigneeInput.trim() || 'Unassigned',
        linkedRunbook: selectedRunbookId || null,
        actor: actor.trim() || 'On-Call Engineer',
      });
      setIncident(updated);
      onNotify('Incident assignment and runbook updated');
    } catch (err) {
      onNotify(err.message || 'Failed to update incident', true);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (noteMessage.trim().length < 2) {
      onNotify('Timeline note must be at least 2 characters.', true);
      return;
    }
    setBusy(true);
    try {
      const updated = await addTimelineNote(incident._id, {
        author: actor.trim() || 'On-Call Engineer',
        message: noteMessage.trim(),
      });
      setIncident(updated);
      setNoteMessage('');
      onNotify('Timeline update recorded');
    } catch (err) {
      onNotify(err.message || 'Failed to add note', true);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete ${incident.incidentKey}? This action cannot be undone.`)) {
      return;
    }
    setBusy(true);
    try {
      await deleteIncident(incident._id);
      onNotify(`Deleted ${incident.incidentKey}`);
      navigate('/');
    } catch (err) {
      onNotify(err.message || 'Failed to delete incident', true);
      setBusy(false);
    }
  }

  function copyCommand(cmd) {
    navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(''), 1600);
  }

  if (loading) {
    return <div className="card empty-state">Loading incident details...</div>;
  }

  if (error || !incident) {
    return (
      <div className="card panel">
        <div className="error-banner">{error || 'Incident not found.'}</div>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Incidents
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> All Incidents
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
            <span className="mono incident-key" style={{ fontSize: '0.92rem' }}>
              {incident.incidentKey}
            </span>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <EnvironmentBadge environment={incident.environment} />
          </div>
          <h1 className="page-title">{incident.title}</h1>
          <p className="page-subtitle">
            Service: <span className="mono">{incident.service}</span> • Opened{' '}
            {formatTimestamp(incident.createdAt)}
            {incident.resolvedAt ? ` • Resolved ${formatTimestamp(incident.resolvedAt)}` : ''}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowPostmortem(true)}
          >
            <FileText size={15} /> Postmortem
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <div className="card panel">
            <h2 className="panel-title">Incident Summary & Status Workflow</h2>
            <p style={{ marginTop: 0, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
              {incident.description}
            </p>

            <div className="workflow-pills" aria-label="Status transitions">
              {INCIDENT_STATUSES.map((statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  disabled={busy}
                  className={`workflow-btn ${incident.status === statusOption ? 'active' : ''}`}
                  onClick={() => handleStatusChange(statusOption)}
                >
                  {statusOption}
                </button>
              ))}
            </div>

            <div className="form-grid">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="actor-input">Your Name (Audit Trail)</label>
                <input
                  id="actor-input"
                  className="input"
                  value={actor}
                  onChange={(e) => setActor(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="status-note-input">Optional Status Transition Note</label>
                <input
                  id="status-note-input"
                  className="input"
                  placeholder="Reason for next status click..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="card panel">
            <h2 className="panel-title">Investigation Timeline ({incident.timeline?.length || 0})</h2>
            <div className="timeline-list">
              {(incident.timeline || []).map((entry) => (
                <div key={entry._id || `${entry.createdAt}-${entry.message}`} className="timeline-item">
                  <div className="timeline-item-header">
                    <span className="timeline-author">{entry.author}</span>
                    <span>{formatTimestamp(entry.createdAt)}</span>
                  </div>
                  <p className="timeline-msg">{entry.message}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: '1 1 240px' }}
                placeholder="Post triage findings, metrics, or mitigation update..."
                value={noteMessage}
                onChange={(e) => setNoteMessage(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Send size={15} /> Post Update
              </button>
            </form>
          </div>
        </div>

        <div>
          <div className="card panel">
            <h2 className="panel-title">Ownership & Linked Runbook</h2>
            <form onSubmit={handleMetadataSave}>
              <div className="field">
                <label htmlFor="detail-assignee">Assignee</label>
                <input
                  id="detail-assignee"
                  className="input"
                  value={assigneeInput}
                  onChange={(e) => setAssigneeInput(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="detail-runbook">Attached Runbook</label>
                <select
                  id="detail-runbook"
                  className="select"
                  value={selectedRunbookId}
                  onChange={(e) => setSelectedRunbookId(e.target.value)}
                >
                  <option value="">No runbook linked</option>
                  {runbooks.map((rb) => (
                    <option key={rb._id} value={rb._id}>
                      {rb.title} ({rb.service})
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-secondary" disabled={busy}>
                Save Assignment
              </button>
            </form>
          </div>

          <div className="card panel">
            <h2 className="panel-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <BookOpen size={17} /> Remediation Steps
              </span>
            </h2>

            {!incident.linkedRunbook ? (
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>
                No runbook attached yet. Select one above or create a new runbook in the Runbooks tab.
              </p>
            ) : (
              <div>
                <div style={{ fontWeight: 650, marginBottom: '0.25rem' }}>
                  {incident.linkedRunbook.title}
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginTop: 0 }}>
                  {incident.linkedRunbook.summary}
                </p>

                {incident.linkedRunbook.steps?.map((step) => (
                  <div key={step.order} className="step-box">
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                      {step.order}. {step.title}
                    </div>
                    {step.command && (
                      <div className="step-cmd-row">
                        <code className="mono">{step.command}</code>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => copyCommand(step.command)}
                          aria-label="Copy command"
                        >
                          {copiedCmd === step.command ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                      </div>
                    )}
                    {step.notes && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                        {step.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showPostmortem && (
        <PostmortemModal
          incident={incident}
          onClose={() => setShowPostmortem(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
