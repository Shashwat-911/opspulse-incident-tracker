import { Router } from 'express';
import { getDatabaseState } from '../config/db.js';

const router = Router();

router.get('/', (req, res) => {
  const database = getDatabaseState();
  const isHealthy = database === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'ok' : 'degraded',
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
