import { ChevronLeft, ChevronRight, Plus, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchIncidentAnalytics, fetchIncidents } from '../api/incidents.js';
import { fetchRunbooks } from '../api/runbooks.js';
import { EnvironmentBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx';
import { CreateIncidentModal } from '../components/CreateIncidentModal.jsx';
import { StatsBar } from '../components/StatsBar.jsx';
import {
  ENVIRONMENTS,
  INCIDENT_STATUSES,
  SEVERITIES,
  formatTimestamp,
} from '../constants/options.js';

export function IncidentsPage({ onNotify }) {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState([]);
  const [summary, setSummary] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [runbooks, setRunbooks] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    severity: '',
    environment: '',
    page: 1,
    limit: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, analyticsData, rbData] = await Promise.all([
        fetchIncidents(filters),
        fetchIncidentAnalytics(),
        fetchRunbooks(),
      ]);
      setIncidents(incData.items || []);
      setSummary(incData.summary || {});
      if (incData.pagination) {
        setPagination(incData.pagination);
      }
      setAnalytics(analyticsData);
      setRunbooks(rbData || []);
    } catch (err) {
      setError(err.message || 'Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadData]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  function resetFilters() {
    setFilters({ search: '', status: '', severity: '', environment: '', page: 1, limit: 10 });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Incident Command</h1>
          <p className="page-subtitle">
            Track active outages, coordinate triage timelines, and attach operational runbooks.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button type="button" className="btn btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Incident
          </button>
        </div>
      </div>

      <StatsBar summary={summary} analytics={analytics} />

      <div className="card">
        <div className="filters-bar">
          <div className="search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search key, title, service, or assignee..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>

          <select
            className="select filter-select"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {INCIDENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="select filter-select"
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) => updateFilter('severity', e.target.value)}
          >
            <option value="">All Severities</option>
            {SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            className="select filter-select"
            aria-label="Filter by environment"
            value={filters.environment}
            onChange={(e) => updateFilter('environment', e.target.value)}
          >
            <option value="">All Environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>

          {(filters.search || filters.status || filters.severity || filters.environment) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Reset
            </button>
          )}
        </div>

        {error && (
          <div style={{ padding: '0 0.9rem' }}>
            <div className="error-banner">{error}</div>
          </div>
        )}

        {loading ? (
          <div className="empty-state">Loading incidents...</div>
        ) : incidents.length === 0 ? (
          <div className="empty-state">
            <p style={{ margin: 0 }}>No incidents match the current filters.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Incident</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Environment</th>
                  <th>Assignee</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => (
                  <tr
                    key={inc._id}
                    className="incident-row"
                    onClick={() => navigate(`/incidents/${inc._id}`)}
                  >
                    <td>
                      <span className="mono incident-key">{inc.incidentKey}</span>
                    </td>
                    <td>
                      <div className="incident-title-cell">{inc.title}</div>
                      <div className="incident-meta-sub">
                        Service: <span className="mono">{inc.service}</span>
                        {inc.linkedRunbook ? ` • Runbook: ${inc.linkedRunbook.title}` : ''}
                      </div>
                    </td>
                    <td>
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td>
                      <StatusBadge status={inc.status} />
                    </td>
                    <td>
                      <EnvironmentBadge environment={inc.environment} />
                    </td>
                    <td>{inc.assignee || 'Unassigned'}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                      {formatTimestamp(inc.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && incidents.length > 0 && (
          <div className="pagination-bar">
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} matching)
            </span>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateIncidentModal
          runbooks={runbooks}
          onClose={() => setShowCreate(false)}
          onCreated={() => loadData()}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
