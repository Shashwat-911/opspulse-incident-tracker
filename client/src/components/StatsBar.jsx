export function StatsBar({ summary }) {
  const activeCount = (summary.open || 0) + (summary.investigating || 0) + (summary.mitigated || 0);

  return (
    <section className="stats-grid" aria-label="Incident Summary Metrics">
      <div className="stat-card">
        <div className="stat-label">Total Incidents</div>
        <div className="stat-value">{summary.total ?? 0}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Active Incidents</div>
        <div className="stat-value accent">{activeCount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Active Critical (SEV1/SEV2)</div>
        <div className="stat-value danger">{summary.criticalActive ?? 0}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Resolved</div>
        <div className="stat-value success">{summary.resolved ?? 0}</div>
      </div>
    </section>
  );
}
