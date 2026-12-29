const mongoose = require('mongoose');

const JOB_STATUSES = [
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
  'Ready for Review',
  'Approved',
  'Failed',
];

const uiGenerationJobSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: JOB_STATUSES,
      default: 'Approved for UI Generation',
      index: true,
    },
    generatedPages: {
      type: [String],
      default: [],
    },
    previewUrl: {
      type: String,
      default: '',
    },
    deploymentId: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
    statusMessage: {
      type: String,
      default: '',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

uiGenerationJobSchema.statics.ACTIVE_STATUSES = [
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
];

module.exports = mongoose.model('UIGenerationJob', uiGenerationJobSchema);
