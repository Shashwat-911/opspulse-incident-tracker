import { Check, Copy, Download, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatTimestamp } from '../constants/options.js';

function buildPostmortemMarkdown(incident) {
  const lines = [
    `# Postmortem Report — ${incident.incidentKey}: ${incident.title}`,
    '',
    `- **Service:** \`${incident.service}\``,
    `- **Environment:** ${incident.environment}`,
    `- **Severity:** ${incident.severity}`,
    `- **Current Status:** ${incident.status}`,
    `- **Assignee:** ${incident.assignee || 'Unassigned'}`,
    `- **Opened:** ${formatTimestamp(incident.createdAt)}`,
    `- **Resolved:** ${incident.resolvedAt ? formatTimestamp(incident.resolvedAt) : 'Not resolved yet'}`,
    '',
    '## Summary & Impact',
    incident.description,
    '',
    '## Investigation Timeline',
  ];

  for (const entry of incident.timeline || []) {
    lines.push(
      `- **${formatTimestamp(entry.createdAt)}** (${entry.author}): ${entry.message}`
    );
  }

  lines.push('', '## Linked Runbook');
  if (!incident.linkedRunbook) {
    lines.push('_No runbook was attached to this incident._');
  } else {
    lines.push(`**${incident.linkedRunbook.title}** (${incident.linkedRunbook.category})`);
    lines.push('');
    for (const step of incident.linkedRunbook.steps || []) {
      lines.push(`${step.order}. **${step.title}**`);
      if (step.command) {
        lines.push(`   - Command: \`${step.command}\``);
      }
      if (step.notes) {
        lines.push(`   - Notes: ${step.notes}`);
      }
    }
  }

  lines.push('', '## Follow-Up Action Items', '- [ ] Verify monitoring alerts & thresholds', '- [ ] Document root cause prevention task');
  return lines.join('\n');
}

export function PostmortemModal({ incident, onClose, onNotify }) {
  const [copied, setCopied] = useState(false);
  const markdown = useMemo(() => buildPostmortemMarkdown(incident), [incident]);

  function handleCopy() {
    navigator.clipboard?.writeText(markdown);
    setCopied(true);
    onNotify('Copied Markdown postmortem to clipboard');
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${incident.incidentKey.toLowerCase()}-postmortem.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${incident.incidentKey.toLowerCase()}-postmortem.md`);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Markdown Postmortem">
      <div className="modal-card" style={{ maxWidth: '720px' }}>
        <div className="modal-header">
          <h2 className="modal-title">Markdown Postmortem — {incident.incidentKey}</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <pre className="markdown-preview mono">{markdown}</pre>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
          <button type="button" className="btn btn-secondary" onClick={handleCopy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleDownload}>
            <Download size={15} /> Download .md
          </button>
        </div>
      </div>
    </div>
  );
}
