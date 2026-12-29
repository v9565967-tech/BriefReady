const mongoose = require('mongoose');

const PROJECT_STATUSES = [
  'Pending',
  'Analyzing Requirements',
  'Requirements Ready',
  'Awaiting Freelancer Review',
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
  'Ready for Review',
  'Approved',
  'Shared with Client',
  'Failed',
];

const requirementItemSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['confirmed', 'unclear', 'missing'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    // Completion is strictly independent from AI classification category
    completed: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ['ai', 'freelancer'],
      default: 'ai',
    },
  },
  { _id: true }
);

const deliverableItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ['ai', 'freelancer'],
      default: 'ai',
    },
  },
  { _id: true }
);

const clarificationQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    answer: {
      type: String,
      default: '',
      trim: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ['ai', 'freelancer'],
      default: 'ai',
    },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    projectName: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: 160,
    },
    clientName: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true,
      maxlength: 120,
    },
    clientEmail: {
      type: String,
      required: [true, 'Client email is required'],
      trim: true,
      lowercase: true,
    },
    originalBrief: {
      type: String,
      required: [true, 'Project brief is required'],
      trim: true,
    },
    referenceLinks: {
      type: [String],
      default: [],
    },
    // Immutable original AI analysis stored separately from freelancer edits
    aiAnalysis: {
      confirmedRequirements: { type: [String], default: [] },
      unclearRequirements: { type: [String], default: [] },
      missingRequirements: { type: [String], default: [] },
      deliverables: { type: [String], default: [] },
      clarificationQuestions: { type: [String], default: [] },
      analyzedAt: { type: Date, default: null },
    },
    // Freelancer-editable checklist items
    freelancerEditedRequirements: {
      type: [requirementItemSchema],
      default: [],
    },
    deliverables: {
      type: [deliverableItemSchema],
      default: [],
    },
    clarificationQuestions: {
      type: [clarificationQuestionSchema],
      default: [],
    },
    // Final approved snapshots sent to UI generation
    approvedRequirements: {
      type: [
        {
          category: { type: String, enum: ['confirmed', 'unclear', 'missing'] },
          description: String,
          completed: Boolean,
        },
      ],
      default: [],
    },
    approvedDeliverables: {
      type: [String],
      default: [],
    },
    clarificationAnswers: {
      type: [
        {
          question: String,
          answer: String,
        },
      ],
      default: [],
    },
    projectNotes: {
      type: String,
      default: '',
      trim: true,
    },
    projectStatus: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'Pending',
      index: true,
    },
    analysisError: {
      type: String,
      default: '',
    },
    analysisRequestId: {
      type: String,
      default: '',
    },
    requirementsApprovedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.statics.PROJECT_STATUSES = PROJECT_STATUSES;

module.exports = mongoose.model('Project', projectSchema);
