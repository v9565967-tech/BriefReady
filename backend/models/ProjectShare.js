const mongoose = require('mongoose');

const projectShareSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      unique: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UIGenerationJob',
      required: true,
    },
    shareToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    approvedAt: {
      type: Date,
      required: true,
    },
    previewUrl: {
      type: String,
      required: true,
    },
    generatedPages: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ProjectShare', projectShareSchema);
