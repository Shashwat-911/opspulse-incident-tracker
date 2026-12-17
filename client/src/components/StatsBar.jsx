function formatMttr(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function StatsBar({ summary, analytics }) {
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
      <div className="stat-card">
        <div className="stat-label">Mean Time to Resolve</div>
        <div className="stat-value">{formatMttr(analytics?.avgResolutionMinutes)}</div>
      </div>
    </section>
  );
}
