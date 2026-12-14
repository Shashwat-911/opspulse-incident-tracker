export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

export const INCIDENT_STATUSES = ['open', 'investigating', 'mitigated', 'resolved'];

export const ENVIRONMENTS = ['production', 'staging', 'development'];

export const RUNBOOK_CATEGORIES = [
  'compute',
  'database',
  'networking',
  'deployment',
  'security',
  'other',
];

export function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
