import { connectDB, disconnectDB } from '../config/db.js';
import { assertDatabaseEnv, env } from '../config/env.js';
import { Counter } from '../models/Counter.js';
import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';

const SAMPLE_RUNBOOKS = [
  {
    title: 'Kubernetes CrashLoopBackOff Recovery',
    service: 'checkout-api',
    category: 'compute',
    severityDefault: 'SEV1',
    summary:
      'Diagnose and recover pods stuck in CrashLoopBackOff due to OOMKills, bad config maps, or failing readiness probes.',
    tags: ['kubernetes', 'pods', 'oom'],
    steps: [
      {
        order: 1,
        title: 'Inspect pod events and exit codes',
        command: 'kubectl describe pod -l app=checkout-api -n prod',
        notes: 'Check Last State reason (OOMKilled vs Error) and recent Warning events.',
      },
      {
        order: 2,
        title: 'Tail logs from the previous terminated container',
        command: 'kubectl logs -l app=checkout-api -n prod --previous --tail=150',
        notes: 'Look for uncaught exceptions, missing secrets, or connection timeouts.',
      },
      {
        order: 3,
        title: 'Roll back latest deployment if caused by recent release',
        command: 'kubectl rollout undo deployment/checkout-api -n prod',
        notes: 'Confirm pod status reaches Running 1/1 before marking mitigated.',
      },
    ],
  },
  {
    title: 'MongoDB Connection Pool Saturation',
    service: 'orders-db',
    category: 'database',
    severityDefault: 'SEV2',
    summary:
      'Mitigate spike in queued database operations caused by long-running unindexed queries or leaked client connections.',
    tags: ['mongodb', 'connections', 'latency'],
    steps: [
      {
        order: 1,
        title: 'Check active slow operations in MongoDB',
        command: 'db.currentOp({ active: true, secs_running: { $gt: 3 } })',
        notes: 'Identify queries performing full collection scans (COLLSCAN).',
      },
      {
        order: 2,
        title: 'Verify connection pool limits on API pods',
        command: 'kubectl get env deployment/orders-service -n prod | grep POOL',
        notes: 'Ensure maxPoolSize stays below cluster connection ceiling.',
      },
      {
        order: 3,
        title: 'Restart degraded service replicas to flush stale sockets',
        command: 'kubectl rollout restart deployment/orders-service -n prod',
        notes: 'Monitor p95 query latency for 10 minutes after restart.',
      },
    ],
  },
  {
    title: 'Edge Ingress TLS Certificate Expiry Mitigation',
    service: 'api-gateway',
    category: 'networking',
    severityDefault: 'SEV1',
    summary:
      'Force cert-manager renewal and verify TLS handshake when edge ingress serves an expired or mismatched certificate.',
    tags: ['tls', 'ingress', 'cert-manager'],
    steps: [
      {
        order: 1,
        title: 'Verify live certificate expiry from edge endpoint',
        command: 'openssl s_client -connect api.example.com:443 -servername api.example.com',
        notes: 'Confirm issuer and NotAfter timestamp.',
      },
      {
        order: 2,
        title: 'Inspect cert-manager CertificateRequest status',
        command: 'kubectl get certificate,certificaterequest -n ingress',
        notes: 'Look for ACME challenge DNS or HTTP01 failures.',
      },
      {
        order: 3,
        title: 'Trigger manual certificate renewal',
        command: 'cmctl renew api-gateway-tls -n ingress',
        notes: 'Confirm ingress secret updates and 200 OK health check.',
      },
    ],
  },
];

async function runSeed() {
  assertDatabaseEnv();
  await connectDB(env.mongodbUri);

  await Incident.deleteMany({});
  await Runbook.deleteMany({});
  await Counter.deleteMany({});

  const runbooks = await Runbook.insertMany(SAMPLE_RUNBOOKS);
  const [k8sRunbook, mongoRunbook, tlsRunbook] = runbooks;

  const now = Date.now();
  const sampleIncidents = [
    {
      incidentKey: 'INC-001',
      title: 'Checkout pods restarting with OOMKilled after v2.14 deploy',
      description:
        'Memory usage spiked to 100% across checkout-api replicas 12 minutes after release v2.14.0 rolled out to us-east production.',
      service: 'checkout-api',
      environment: 'production',
      severity: 'SEV1',
      status: 'investigating',
      assignee: 'Shashwat Yadav',
      linkedRunbook: k8sRunbook._id,
      timeline: [
        {
          eventType: 'created',
          author: 'Alertmanager',
          message: 'Incident INC-001 opened for checkout-api (SEV1, production).',
          createdAt: new Date(now - 95 * 60 * 1000),
        },
        {
          eventType: 'runbook_linked',
          author: 'Shashwat Yadav',
          message: `Linked runbook "${k8sRunbook.title}".`,
          createdAt: new Date(now - 90 * 60 * 1000),
        },
        {
          eventType: 'status_change',
          author: 'Shashwat Yadav',
          message: 'Status changed from open to investigating — checking heap snapshot.',
          createdAt: new Date(now - 75 * 60 * 1000),
        },
      ],
    },
    {
      incidentKey: 'INC-002',
      title: 'Elevated write latency on orders-db primary cluster',
      description:
        'P95 write latency crossed 1,400ms during peak flash-sale traffic due to unindexed aggregation queries.',
      service: 'orders-db',
      environment: 'production',
      severity: 'SEV2',
      status: 'mitigated',
      assignee: 'Ananya Verma',
      linkedRunbook: mongoRunbook._id,
      timeline: [
        {
          eventType: 'created',
          author: 'Grafana OnCall',
          message: 'Incident INC-002 opened for orders-db (SEV2, production).',
          createdAt: new Date(now - 4 * 60 * 60 * 1000),
        },
        {
          eventType: 'status_change',
          author: 'Ananya Verma',
          message:
            'Status changed from investigating to mitigated — killed slow aggregation op and scaled read replicas.',
          createdAt: new Date(now - 2 * 60 * 60 * 1000),
        },
      ],
    },
    {
      incidentKey: 'INC-003',
      title: 'Staging ingress cert-manager ACME DNS challenge failing',
      description:
        'Staging wildcard certificate renewal failed with DNS propagation timeout; expiry in 48 hours.',
      service: 'api-gateway',
      environment: 'staging',
      severity: 'SEV3',
      status: 'open',
      assignee: 'Unassigned',
      linkedRunbook: tlsRunbook._id,
      timeline: [
        {
          eventType: 'created',
          author: 'CertWatch',
          message: 'Incident INC-003 opened for api-gateway (SEV3, staging).',
          createdAt: new Date(now - 35 * 60 * 1000),
        },
      ],
    },
    {
      incidentKey: 'INC-004',
      title: 'Webhook dispatcher queue backlog cleared after worker scale-up',
      description:
        'Outbound webhook queue accumulated 18k delayed jobs following upstream partner timeout.',
      service: 'webhook-worker',
      environment: 'production',
      severity: 'SEV4',
      status: 'resolved',
      assignee: 'Rohan Mehta',
      linkedRunbook: null,
      resolvedAt: new Date(now - 6 * 60 * 60 * 1000),
      timeline: [
        {
          eventType: 'created',
          author: 'Rohan Mehta',
          message: 'Incident INC-004 opened for webhook-worker (SEV4, production).',
          createdAt: new Date(now - 8 * 60 * 60 * 1000),
        },
        {
          eventType: 'status_change',
          author: 'Rohan Mehta',
          message: 'Status changed from mitigated to resolved — queue depth back to 0.',
          createdAt: new Date(now - 6 * 60 * 60 * 1000),
        },
      ],
    },
  ];

  await Incident.insertMany(sampleIncidents);
  await Counter.create({ _id: 'incident', seq: sampleIncidents.length });

  console.log(
    `Seeded ${runbooks.length} runbooks and ${sampleIncidents.length} incidents.`
  );
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
