import { Router } from 'express';
import * as runbookController from '../controllers/runbookController.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { idParamSchema } from '../validators/incidentValidator.js';
import {
  createRunbookSchema,
  listRunbooksQuerySchema,
  updateRunbookSchema,
} from '../validators/runbookValidator.js';

const router = Router();

router.get(
  '/',
  validateRequest(listRunbooksQuerySchema, 'query'),
  asyncHandler(runbookController.listRunbooks)
);

router.get(
  '/:id',
  validateRequest(idParamSchema, 'params'),
  asyncHandler(runbookController.getRunbook)
);

router.post(
  '/',
  validateRequest(createRunbookSchema, 'body'),
  asyncHandler(runbookController.createRunbook)
);

router.put(
  '/:id',
  validateRequest(idParamSchema, 'params'),
  validateRequest(updateRunbookSchema, 'body'),
  asyncHandler(runbookController.updateRunbook)
);

router.delete(
  '/:id',
  validateRequest(idParamSchema, 'params'),
  asyncHandler(runbookController.deleteRunbook)
);

export default router;
