export function SeverityBadge({ severity }) {
  const key = (severity || 'SEV3').toLowerCase();
  return <span className={`badge sev-${key}`}>{severity}</span>;
}

export function StatusBadge({ status }) {
  const key = (status || 'open').toLowerCase();
  return <span className={`badge status-${key}`}>{status}</span>;
}

export function EnvironmentBadge({ environment }) {
  return <span className="badge env-badge">{environment}</span>;
}
