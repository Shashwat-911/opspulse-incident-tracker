import { z } from 'zod';
import { RUNBOOK_CATEGORIES, SEVERITIES } from '../constants/enums.js';

const optionalEmptyToUndefined = (schema) =>
  z.preprocess((val) => (val === '' ? undefined : val), schema.optional());

export const runbookStepSchema = z.object({
  order: z.number().int().min(1).optional(),
  title: z.string().trim().min(2, 'Step title must be at least 2 characters.').max(140),
  command: z.string().trim().max(500).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const createRunbookSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
  service: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Service must be at least 2 characters.')
    .max(80),
  category: z.enum(RUNBOOK_CATEGORIES).default('other'),
  severityDefault: z.enum(SEVERITIES).default('SEV3'),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters.').max(1000),
  steps: z.array(runbookStepSchema).min(1, 'Provide at least one remediation step.'),
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(32))
    .max(10)
    .optional()
    .default([]),
});

export const updateRunbookSchema = createRunbookSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one runbook field to update.',
  });

export const listRunbooksQuerySchema = z.object({
  search: optionalEmptyToUndefined(z.string().trim().max(100)),
  category: optionalEmptyToUndefined(z.enum(RUNBOOK_CATEGORIES)),
  service: optionalEmptyToUndefined(z.string().trim().toLowerCase().max(80)),
});
