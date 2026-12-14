import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';

let mongoServer;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
  app = createApp();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('OpsPulse REST API Integration Tests', () => {
  it('returns healthy status on GET /api/health', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('validates, creates, filters, updates, and protects linked runbooks', async () => {
    // Validation error when steps are empty and summary is too short
    const badRes = await request(app).post('/api/runbooks').send({
      title: 'Bad',
      service: 'auth',
      summary: 'Short',
      steps: [],
    });

    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.error.code).toBe('VALIDATION_ERROR');

    // Create valid runbook
    const createRes = await request(app)
      .post('/api/runbooks')
      .send({
        title: 'Redis Memory Pressure Mitigation',
        service: 'session-cache',
        category: 'database',
        severityDefault: 'SEV2',
        summary: 'Evict stale session keys and inspect memory fragmentation.',
        tags: ['redis', 'cache'],
        steps: [
          {
            title: 'Inspect Redis memory stats',
            command: 'redis-cli INFO memory',
            notes: 'Verify used_memory_peak and mem_fragmentation_ratio.',
          },
        ],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.steps[0].order).toBe(1);
    const runbookId = createRes.body.data._id;

    // Regex metacharacters in search should not crash MongoDB $regex
    const regexSafeRes = await request(app).get('/api/runbooks?search=[redis');
    expect(regexSafeRes.status).toBe(200);
    expect(regexSafeRes.body.data).toHaveLength(0);

    // Search match
    const searchRes = await request(app).get('/api/runbooks?search=Redis&category=database');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    // Update runbook
    const updateRes = await request(app)
      .put(`/api/runbooks/${runbookId}`)
      .send({ severityDefault: 'SEV1' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.severityDefault).toBe('SEV1');

    // Link runbook to an incident and verify deletion is blocked (409)
    await request(app).post('/api/incidents').send({
      title: 'Session cache eviction spike in EU region',
      description: 'Redis hit rate dropped below 60% after burst traffic.',
      service: 'session-cache',
      environment: 'production',
      severity: 'SEV2',
      linkedRunbook: runbookId,
    });

    const blockedDelete = await request(app).delete(`/api/runbooks/${runbookId}`);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error.code).toBe('RUNBOOK_IN_USE');
  });

  it('handles full incident lifecycle, sequential keys, timeline notes, and error cases', async () => {
    const rbRes = await request(app)
      .post('/api/runbooks')
      .send({
        title: 'API Gateway Timeout Triage',
        service: 'gateway',
        category: 'networking',
        summary: 'Inspect upstream connection timeouts and ingress health.',
        steps: [{ title: 'Check ingress pods', command: 'kubectl get pods -n ingress' }],
      });
    const runbookId = rbRes.body.data._id;

    // Create first incident
    const first = await request(app).post('/api/incidents').send({
      title: 'Gateway 504 errors on payment routes',
      description: 'Upstream service latency exceeded 30s timeout threshold.',
      service: 'gateway',
      environment: 'production',
      severity: 'SEV1',
      assignee: 'Shashwat',
      linkedRunbook: runbookId,
      actor: 'Alertmanager',
    });

    expect(first.status).toBe(201);
    expect(first.body.data.incidentKey).toBe('INC-001');
    expect(first.body.data.linkedRunbook.title).toBe('API Gateway Timeout Triage');
    expect(first.body.data.timeline).toHaveLength(2);

    // Create second incident with blank actor/assignee -> defaults safely
    const second = await request(app).post('/api/incidents').send({
      title: 'Staging worker memory leak warning',
      description: 'Worker RSS grew steadily over 4 hours on staging node.',
      service: 'worker',
      environment: 'staging',
      severity: 'SEV3',
      actor: '',
      assignee: '',
    });
    expect(second.status).toBe(201);
    expect(second.body.data.incidentKey).toBe('INC-002');
    expect(second.body.data.assignee).toBe('Unassigned');
    expect(second.body.data.timeline[0].author).toBe('On-Call Engineer');

    // Add timeline note
    const noteRes = await request(app)
      .post(`/api/incidents/${first.body.data._id}/timeline`)
      .send({
        author: 'Shashwat',
        message: 'Identified stalled upstream connection pool on node-3.',
      });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.timeline).toHaveLength(3);

    // Transition status to resolved
    const resolveRes = await request(app)
      .patch(`/api/incidents/${first.body.data._id}`)
      .send({
        status: 'resolved',
        actor: 'Shashwat',
        statusNote: 'Drained bad pod and confirmed 0% 5xx rate',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('resolved');
    expect(resolveRes.body.data.resolvedAt).toBeTruthy();

    // Summary stats reflect resolved vs open counts
    const listRes = await request(app).get('/api/incidents?severity=SEV1');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items).toHaveLength(1);
    expect(listRes.body.data.summary).toEqual({
      total: 2,
      open: 1,
      investigating: 0,
      mitigated: 0,
      resolved: 1,
      criticalActive: 0,
    });

    // Error handling: invalid ObjectId & missing incident & unknown route
    const invalidId = await request(app).get('/api/incidents/not-an-object-id');
    expect(invalidId.status).toBe(400);

    const missingId = await request(app).get('/api/incidents/000000000000000000000000');
    expect(missingId.status).toBe(404);
    expect(missingId.body.error.code).toBe('INCIDENT_NOT_FOUND');

    const unknownRoute = await request(app).get('/api/unknown');
    expect(unknownRoute.status).toBe(404);

    // Delete incident
    const deleteRes = await request(app).delete(`/api/incidents/${second.body.data._id}`);
    expect(deleteRes.status).toBe(200);
  });
});
