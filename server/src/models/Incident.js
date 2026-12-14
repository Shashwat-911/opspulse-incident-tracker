import mongoose from 'mongoose';
import {
  ENVIRONMENTS,
  INCIDENT_STATUSES,
  SEVERITIES,
  TIMELINE_EVENT_TYPES,
} from '../constants/enums.js';

const timelineEntrySchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: TIMELINE_EVENT_TYPES,
      default: 'note',
    },
    author: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
      default: 'On-Call Engineer',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 1000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentKey: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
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
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      default: 'production',
      index: true,
    },
    severity: {
      type: String,
      enum: SEVERITIES,
      required: true,
      default: 'SEV3',
      index: true,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
      default: 'open',
      index: true,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Unassigned',
    },
    linkedRunbook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      default: null,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const Incident = mongoose.model('Incident', incidentSchema);
