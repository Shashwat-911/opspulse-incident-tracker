import mongoose from 'mongoose';
import { RUNBOOK_CATEGORIES, SEVERITIES } from '../constants/enums.js';

const runbookStepSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    command: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    service: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 80,
      index: true,
    },
    category: {
      type: String,
      enum: RUNBOOK_CATEGORIES,
      default: 'other',
      index: true,
    },
    severityDefault: {
      type: String,
      enum: SEVERITIES,
      default: 'SEV3',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000,
    },
    steps: {
      type: [runbookStepSchema],
      validate: {
        validator: (steps) => Array.isArray(steps) && steps.length >= 1,
        message: 'A runbook must define at least one remediation step.',
      },
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Runbook = mongoose.model('Runbook', runbookSchema);
