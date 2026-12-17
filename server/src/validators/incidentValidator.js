import { z } from 'zod';
import { ENVIRONMENTS, INCIDENT_STATUSES, SEVERITIES } from '../constants/enums.js';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid 24-character MongoDB ObjectId.');

const optionalEmptyToUndefined = (schema) =>
  z.preprocess((val) => (val === '' ? undefined : val), schema.optional());

const defaultActor = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? 'On-Call Engineer' : val),
  z.string().trim().min(2).max(80).default('On-Call Engineer')
);

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const createIncidentSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters.').max(160),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(3000),
  service: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Service name must be at least 2 characters.')
    .max(80),
  environment: z.enum(ENVIRONMENTS).default('production'),
  severity: z.enum(SEVERITIES).default('SEV3'),
  assignee: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? 'Unassigned' : val),
    z.string().trim().max(80).default('Unassigned')
  ),
  linkedRunbook: z.preprocess(
    (val) => (val === '' || val === undefined ? null : val),
    objectIdSchema.nullable()
  ),
  actor: defaultActor,
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(5).max(160).optional(),
    description: z.string().trim().min(10).max(3000).optional(),
    service: z.string().trim().toLowerCase().min(2).max(80).optional(),
    environment: z.enum(ENVIRONMENTS).optional(),
    severity: z.enum(SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    assignee: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? 'Unassigned' : val),
      z.string().trim().max(80).optional()
    ),
    linkedRunbook: z.preprocess(
      (val) => (val === '' ? null : val),
      objectIdSchema.nullable().optional()
    ),
    actor: defaultActor,
    statusNote: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) => {
      const editableKeys = [
        'title',
        'description',
        'service',
        'environment',
        'severity',
        'status',
        'assignee',
        'linkedRunbook',
      ];
      return editableKeys.some((key) => data[key] !== undefined);
    },
    { message: 'Provide at least one incident field to update.' }
  );

export const addTimelineEntrySchema = z.object({
  author: defaultActor,
  message: z.string().trim().min(2, 'Update note must be at least 2 characters.').max(1000),
});

export const listIncidentsQuerySchema = z.object({
  search: optionalEmptyToUndefined(z.string().trim().max(100)),
  status: optionalEmptyToUndefined(z.enum(INCIDENT_STATUSES)),
  severity: optionalEmptyToUndefined(z.enum(SEVERITIES)),
  environment: optionalEmptyToUndefined(z.enum(ENVIRONMENTS)),
  service: optionalEmptyToUndefined(z.string().trim().toLowerCase().max(80)),
  page: z.preprocess(
    (val) => (val === '' || val === undefined ? 1 : Number(val)),
    z.number().int().min(1).default(1)
  ),
  limit: z.preprocess(
    (val) => (val === '' || val === undefined ? 10 : Number(val)),
    z.number().int().min(1).max(50).default(10)
  ),
});
