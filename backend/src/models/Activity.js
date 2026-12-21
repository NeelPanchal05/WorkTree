import mongoose from 'mongoose';
import { ACTIVITY_ACTION_VALUES } from '../constants/taskEnums.js';

const activitySchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: [true, 'Task reference is required'],
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Actor is required'],
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTION_VALUES,
      required: [true, 'Action is required'],
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent direct mutation of audit/activity records
const blockModification = function () {
  throw new Error('Activity history records are immutable and cannot be modified.');
};

activitySchema.pre('updateOne', blockModification);
activitySchema.pre('updateMany', blockModification);
activitySchema.pre('findOneAndUpdate', blockModification);

activitySchema.index({ taskId: 1, createdAt: -1 });
activitySchema.index({ projectId: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);