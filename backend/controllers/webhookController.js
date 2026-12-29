const Project = require('../models/Project');
const UIGenerationJob = require('../models/UIGenerationJob');
const AppError = require('../utils/AppError');
const {
  requirementAnalysisCallbackSchema,
  uiGenerationCallbackSchema,
  uiGenerationStatusCallbackSchema,
} = require('../utils/validators');

// POST /api/webhooks/requirement-analysis
const handleRequirementAnalysisCallback = async (req, res) => {
  const data = requirementAnalysisCallbackSchema.parse(req.body);
  const project = await Project.findById(data.projectId);
  if (!project) {
    throw new AppError('Project not found for requirement analysis callback.', 404);
  }

  if (data.error) {
    project.projectStatus = 'Failed';
    project.analysisError = data.error;
    await project.save();
    return res.status(200).json({ success: true, status: 'Failed' });
  }

  // Idempotency guard: if already analyzed with the same requestId and already has aiAnalysis
  if (
    data.requestId &&
    project.analysisRequestId === data.requestId &&
    project.aiAnalysis?.analyzedAt &&
    project.projectStatus !== 'Analyzing Requirements'
  ) {
    return res.status(200).json({
      success: true,
      idempotent: true,
      message: 'Analysis already recorded for this requestId.',
    });
  }

  // Store immutable original AI analysis
  project.aiAnalysis = {
    confirmedRequirements: data.confirmedRequirements,
    unclearRequirements: data.unclearRequirements,
    missingRequirements: data.missingRequirements,
    deliverables: data.deliverables,
    clarificationQuestions: data.clarificationQuestions,
    analyzedAt: new Date(),
  };

  // Populate freelancer-editable checklist items with completed: false
  const editedRequirements = [
    ...data.confirmedRequirements.map((desc) => ({
      category: 'confirmed',
      description: desc,
      completed: false,
      source: 'ai',
    })),
    ...data.unclearRequirements.map((desc) => ({
      category: 'unclear',
      description: desc,
      completed: false,
      source: 'ai',
    })),
    ...data.missingRequirements.map((desc) => ({
      category: 'missing',
      description: desc,
      completed: false,
      source: 'ai',
    })),
  ];

  project.freelancerEditedRequirements = editedRequirements;
  project.deliverables = data.deliverables.map((desc) => ({
    description: desc,
    completed: false,
    source: 'ai',
  }));
  project.clarificationQuestions = data.clarificationQuestions.map((q) => ({
    question: q,
    answer: '',
    completed: false,
    source: 'ai',
  }));

  project.projectStatus = 'Awaiting Freelancer Review';
  project.analysisError = '';
  await project.save();

  res.status(200).json({
    success: true,
    projectId: project._id,
    projectStatus: project.projectStatus,
  });
};

// POST /api/webhooks/ui-generation-status
const handleUIGenerationStatusCallback = async (req, res) => {
  const data = uiGenerationStatusCallbackSchema.parse(req.body);

  const project = await Project.findById(data.projectId);
  if (!project) throw new AppError('Project not found.', 404);

  const jobQuery = data.jobId
    ? { _id: data.jobId, projectId: project._id }
    : { projectId: project._id };

  const job = await UIGenerationJob.findOne(jobQuery).sort({ createdAt: -1 });
  if (job) {
    job.status = data.status;
    if (data.message) job.statusMessage = data.message;
    await job.save();
  }

  project.projectStatus = data.status;
  await project.save();

  res.status(200).json({
    success: true,
    status: data.status,
  });
};

// POST /api/webhooks/ui-generation
const handleUIGenerationCallback = async (req, res) => {
  const data = uiGenerationCallbackSchema.parse(req.body);

  const project = await Project.findById(data.projectId);
  if (!project) throw new AppError('Project not found.', 404);

  const jobQuery = data.jobId
    ? { _id: data.jobId, projectId: project._id }
    : { projectId: project._id };

  const job = await UIGenerationJob.findOne(jobQuery).sort({ createdAt: -1 });
  if (!job) throw new AppError('UI generation job not found.', 404);

  // Idempotency guard
  if (job.status === 'Ready for Review' && job.previewUrl === data.previewUrl) {
    return res.status(200).json({
      success: true,
      idempotent: true,
      message: 'UI generation result already recorded.',
    });
  }

  const isFailed = data.generationStatus === 'failed' || data.generationStatus === 'Failed';

  if (isFailed) {
    job.status = 'Failed';
    job.errorMessage = data.errorMessage || data.message || 'UI generation failed.';
    job.completedAt = new Date();
    await job.save();

    project.projectStatus = 'Failed';
    await project.save();

    return res.status(200).json({
      success: true,
      status: 'Failed',
    });
  }

  if (!data.previewUrl || !/^https?:\/\//i.test(data.previewUrl)) {
    throw new AppError('A valid deployed previewUrl (http/https) is required.', 400);
  }

  job.status = 'Ready for Review';
  job.previewUrl = data.previewUrl;
  job.generatedPages = data.generatedPages || [];
  job.deploymentId = data.deploymentId || '';
  job.statusMessage = data.message || 'UI generated and deployed successfully.';
  job.errorMessage = '';
  job.completedAt = new Date();
  await job.save();

  project.projectStatus = 'Ready for Review';
  await project.save();

  res.status(200).json({
    success: true,
    status: 'Ready for Review',
    previewUrl: job.previewUrl,
  });
};

module.exports = {
  handleRequirementAnalysisCallback,
  handleUIGenerationStatusCallback,
  handleUIGenerationCallback,
};
