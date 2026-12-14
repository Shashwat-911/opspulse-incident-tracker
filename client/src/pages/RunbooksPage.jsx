import { Check, Copy, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { deleteRunbook, fetchRunbooks } from '../api/runbooks.js';
import { SeverityBadge } from '../components/Badges.jsx';
import { CreateRunbookModal } from '../components/CreateRunbookModal.jsx';
import { RUNBOOK_CATEGORIES } from '../constants/options.js';

export function RunbooksPage({ onNotify }) {
  const [runbooks, setRunbooks] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState('');

  const loadRunbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRunbooks(filters);
      setRunbooks(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load runbooks.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadRunbooks();
  }, [loadRunbooks]);

  async function handleDelete(rb) {
    if (!window.confirm(`Delete runbook "${rb.title}"?`)) return;
    try {
      await deleteRunbook(rb._id);
      onNotify(`Deleted runbook "${rb.title}"`);
      loadRunbooks();
    } catch (err) {
      onNotify(err.message || 'Failed to delete runbook.', true);
    }
  }

  function copyCommand(cmd) {
    navigator.clipboard?.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(''), 1600);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Operational Runbooks</h1>
          <p className="page-subtitle">
            Standardized diagnostic playbooks and CLI commands linked directly to incidents.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> New Runbook
        </button>
      </div>

      <div className="card filters-bar">
        <div className="search-wrap">
          <Search size={15} className="search-icon" />
          <input
            type="search"
            className="input"
            placeholder="Search runbooks by title, service, or tag..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          />
        </div>

        <select
          className="select filter-select"
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
        >
          <option value="">All Categories</option>
          {RUNBOOK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="card empty-state">Loading runbooks...</div>
      ) : runbooks.length === 0 ? (
        <div className="card empty-state">
          No runbooks found. Create one to standardize remediation steps.
        </div>
      ) : (
        <div className="runbooks-grid">
          {runbooks.map((rb) => (
            <article key={rb._id} className="card runbook-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                    <SeverityBadge severity={rb.severityDefault} />
                    <span className="badge env-badge">{rb.category}</span>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent)' }}>
                      {rb.service}
                    </span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.05rem' }}>{rb.title}</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(rb)}
                  aria-label={`Delete ${rb.title}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {rb.summary}
              </p>

              {rb.tags?.length > 0 && (
                <div className="tag-row">
                  {rb.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 650, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Steps ({rb.steps?.length || 0})
                </div>
                {rb.steps?.map((step) => (
                  <div key={step.order} className="step-box">
                    <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>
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
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                        {step.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateRunbookModal
          onClose={() => setShowCreate(false)}
          onCreated={() => loadRunbooks()}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
