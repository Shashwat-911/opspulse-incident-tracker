import { Router } from 'express';
import * as incidentController from '../controllers/incidentController.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  addTimelineEntrySchema,
  createIncidentSchema,
  idParamSchema,
  listIncidentsQuerySchema,
  updateIncidentSchema,
} from '../validators/incidentValidator.js';

const router = Router();

router.get(
  '/',
  validateRequest(listIncidentsQuerySchema, 'query'),
  asyncHandler(incidentController.listIncidents)
);

router.get('/analytics', asyncHandler(incidentController.getIncidentAnalytics));

router.get(
  '/:id',
  validateRequest(idParamSchema, 'params'),
  asyncHandler(incidentController.getIncident)
);

router.post(
  '/',
  validateRequest(createIncidentSchema, 'body'),
  asyncHandler(incidentController.createIncident)
);

router.patch(
  '/:id',
  validateRequest(idParamSchema, 'params'),
  validateRequest(updateIncidentSchema, 'body'),
  asyncHandler(incidentController.updateIncident)
);

router.post(
  '/:id/timeline',
  validateRequest(idParamSchema, 'params'),
  validateRequest(addTimelineEntrySchema, 'body'),
  asyncHandler(incidentController.addTimelineEntry)
);

router.delete(
  '/:id',
  validateRequest(idParamSchema, 'params'),
  asyncHandler(incidentController.deleteIncident)
);

export default router;
