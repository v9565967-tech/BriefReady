
const crypto = require('crypto');
const mongoose = require('mongoose');

const Project = require('../models/Project');
const UIGenerationJob = require('../models/UIGenerationJob');
const ProjectShare = require('../models/ProjectShare');
const AppError = require('../utils/AppError');

const {
  createProjectSchema,
  requirementItemInputSchema,
  requirementUpdateSchema,
  deliverableInputSchema,
  deliverableUpdateSchema,
  questionInputSchema,
  questionUpdateSchema,
  updateProjectMetaSchema,
} = require('../utils/validators');

const {
  triggerRequirementAnalysisWebhook,
  triggerUIGenerationWebhook,
} = require('../services/n8nService');

// --------------------------------------------------
// OWNERSHIP HELPERS
// --------------------------------------------------

const getFreelancerOwnedProject = async (projectId, freelancerId) => {
  if (!mongoose.isValidObjectId(projectId)) {
    throw new AppError('Project not found or you do not have access.', 404);
  }

  const project = await Project.findOne({
    _id: projectId,
    freelancerId,
  });

  if (!project) {
    throw new AppError('Project not found or you do not have access.', 404);
  }

  return project;
};

// --------------------------------------------------
// REQUIREMENT ANALYSIS WORKFLOW
// --------------------------------------------------

const dispatchRequirementAnalysis = async (project) => {
  const requestId = crypto.randomUUID();

  project.analysisRequestId = requestId;
  project.projectStatus = 'Analyzing Requirements';
  project.analysisError = '';

  await project.save();

  try {
    const result = await triggerRequirementAnalysisWebhook(project, requestId);

    if (!result.triggered) {
      project.projectStatus = 'Pending';
      project.analysisError = result.reason || 'Workflow was not triggered.';
      await project.save();
    }
  } catch (err) {
    project.projectStatus = 'Failed';
    project.analysisError =
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      'Failed to trigger requirement analysis workflow.';

    await project.save();
  }
};

// --------------------------------------------------
// CREATE PROJECT (CLIENT OR FREELANCER)
// --------------------------------------------------

const createProject = async (req, res) => {
  const data = createProjectSchema.parse(req.body);
  const isFreelancer = req.user.role === 'freelancer';

  const project = await Project.create({
    // A freelancer's project is privately owned by that freelancer.
    // A client-created project remains owned by that client.
    clientId: isFreelancer ? null : req.user._id,
    freelancerId: isFreelancer ? req.user._id : null,

    projectName: data.projectName,
    clientName: data.clientName || (isFreelancer ? 'Not provided' : req.user.name),
    clientEmail: data.clientEmail || (isFreelancer ? '' : req.user.email),

    originalBrief: data.originalBrief,
    referenceLinks: data.referenceLinks || [],
    projectStatus: 'Pending',
  });

  dispatchRequirementAnalysis(project).catch((err) => {
    console.error('[Workflow1 Dispatch Error]', err.message);
  });

  res.status(201).json({
    success: true,
    project,
    message: 'Project submitted. Requirement analysis has been initiated.',
  });
};

// --------------------------------------------------
// RETRY REQUIREMENT ANALYSIS (FREELANCER)
// --------------------------------------------------

const retryRequirementAnalysis = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  await dispatchRequirementAnalysis(project);

  res.status(200).json({
    success: true,
    project,
  });
};

// --------------------------------------------------
// GET CLIENT PROJECTS
// --------------------------------------------------

const getClientProjects = async (req, res) => {
  const projects = await Project.find({
    clientId: req.user._id,
  })
    .select('-projectNotes -aiAnalysis -freelancerEditedRequirements -clarificationQuestions')
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);

  const shares = await ProjectShare.find({
    projectId: { $in: projectIds },
    isActive: true,
  }).lean();

  const shareMap = new Map(
    shares.map((s) => [s.projectId.toString(), s])
  );

  const enriched = projects.map((project) => {
    const share = shareMap.get(project._id.toString());

    return {
      ...project,
      share: share
        ? {
            shareToken: share.shareToken,
            previewUrl: share.previewUrl,
            approvedAt: share.approvedAt,
            generatedPages: share.generatedPages,
          }
        : null,
    };
  });

  res.status(200).json({
    success: true,
    projects: enriched,
  });
};

// --------------------------------------------------
// GET FREELANCER PROJECTS (ONLY THEIR OWN PROJECTS)
// --------------------------------------------------

const getFreelancerProjects = async (req, res) => {
  const { q, status } = req.query;

  const filter = {
    freelancerId: req.user._id,
  };

  if (status && status !== 'All') {
    filter.projectStatus = status;
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(
      String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );

    filter.$or = [
      { projectName: regex },
      { clientName: regex },
      { clientEmail: regex },
    ];
  }

  const projects = await Project.find(filter)
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);

  const [jobs, shares] = await Promise.all([
    UIGenerationJob.find({
      projectId: { $in: projectIds },
    })
      .sort({ createdAt: -1 })
      .lean(),

    ProjectShare.find({
      projectId: { $in: projectIds },
      isActive: true,
    }).lean(),
  ]);

  const latestJobMap = new Map();

  for (const job of jobs) {
    const key = job.projectId.toString();

    if (!latestJobMap.has(key)) {
      latestJobMap.set(key, job);
    }
  }

  const shareMap = new Map(
    shares.map((s) => [s.projectId.toString(), s])
  );

  const enriched = projects.map((project) => {
    const key = project._id.toString();

    return {
      ...project,
      latestJob: latestJobMap.get(key) || null,
      share: shareMap.get(key) || null,
    };
  });

  res.status(200).json({
    success: true,
    projects: enriched,
  });
};

// --------------------------------------------------
// GET SINGLE PROJECT (OWNER ONLY)
// --------------------------------------------------

const getProjectById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Project not found or you do not have access.', 404);
  }

  const isClient = req.user.role === 'client';

  const filter = isClient
    ? {
        _id: req.params.id,
        clientId: req.user._id,
      }
    : {
        _id: req.params.id,
        freelancerId: req.user._id,
      };

  const project = await Project.findOne(filter).lean();

  if (!project) {
    throw new AppError('Project not found or you do not have access.', 404);
  }

  const share = await ProjectShare.findOne({
    projectId: project._id,
    isActive: true,
  }).lean();

  if (isClient) {
    return res.status(200).json({
      success: true,
      project: {
        _id: project._id,
        projectName: project.projectName,
        clientName: project.clientName,
        clientEmail: project.clientEmail,
        originalBrief: project.originalBrief,
        referenceLinks: project.referenceLinks,
        projectStatus: project.projectStatus,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        share: share
          ? {
              shareToken: share.shareToken,
              previewUrl: share.previewUrl,
              approvedAt: share.approvedAt,
              generatedPages: share.generatedPages,
            }
          : null,
      },
    });
  }

  const latestJob = await UIGenerationJob.findOne({
    projectId: project._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({
    success: true,
    project: {
      ...project,
      latestJob,
      share,
    },
  });
};

// --------------------------------------------------
// UPDATE PROJECT META
// --------------------------------------------------

const updateProjectMeta = async (req, res) => {
  const data = updateProjectMetaSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  if (data.projectNotes !== undefined) {
    project.projectNotes = data.projectNotes;
  }

  if (data.projectStatus !== undefined) {
    project.projectStatus = data.projectStatus;
  }

  await project.save();

  res.status(200).json({
    success: true,
    project,
  });
};

// --------------------------------------------------
// REQUIREMENTS CHECKLIST
// --------------------------------------------------

const addRequirement = async (req, res) => {
  const data = requirementItemInputSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  project.freelancerEditedRequirements.push({
    category: data.category,
    description: data.description,
    completed: Boolean(data.completed),
    source: 'freelancer',
  });

  await project.save();

  res.status(201).json({
    success: true,
    freelancerEditedRequirements: project.freelancerEditedRequirements,
  });
};

const updateRequirement = async (req, res) => {
  const data = requirementUpdateSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const item = project.freelancerEditedRequirements.id(req.params.itemId);

  if (!item) {
    throw new AppError('Requirement item not found.', 404);
  }

  if (data.category !== undefined) item.category = data.category;
  if (data.description !== undefined) item.description = data.description;
  if (data.completed !== undefined) item.completed = data.completed;

  await project.save();

  res.status(200).json({
    success: true,
    freelancerEditedRequirements: project.freelancerEditedRequirements,
  });
};

const deleteRequirement = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const item = project.freelancerEditedRequirements.id(req.params.itemId);

  if (!item) {
    throw new AppError('Requirement item not found.', 404);
  }

  item.deleteOne();
  await project.save();

  res.status(200).json({
    success: true,
    freelancerEditedRequirements: project.freelancerEditedRequirements,
  });
};

// --------------------------------------------------
// DELIVERABLES CHECKLIST
// --------------------------------------------------

const addDeliverable = async (req, res) => {
  const data = deliverableInputSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  project.deliverables.push({
    description: data.description,
    completed: Boolean(data.completed),
    source: 'freelancer',
  });

  await project.save();

  res.status(201).json({
    success: true,
    deliverables: project.deliverables,
  });
};

const updateDeliverable = async (req, res) => {
  const data = deliverableUpdateSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const item = project.deliverables.id(req.params.itemId);

  if (!item) {
    throw new AppError('Deliverable item not found.', 404);
  }

  if (data.description !== undefined) item.description = data.description;
  if (data.completed !== undefined) item.completed = data.completed;

  await project.save();

  res.status(200).json({
    success: true,
    deliverables: project.deliverables,
  });
};

const deleteDeliverable = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const item = project.deliverables.id(req.params.itemId);

  if (!item) {
    throw new AppError('Deliverable item not found.', 404);
  }

  item.deleteOne();
  await project.save();

  res.status(200).json({
    success: true,
    deliverables: project.deliverables,
  });
};

// --------------------------------------------------
// CLARIFICATION QUESTIONS
// --------------------------------------------------

const addClarificationQuestion = async (req, res) => {
  const data = questionInputSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  project.clarificationQuestions.push({
    question: data.question,
    answer: data.answer || '',
    completed: Boolean(data.completed),
    source: 'freelancer',
  });

  await project.save();

  res.status(201).json({
    success: true,
    clarificationQuestions: project.clarificationQuestions,
  });
};

const updateClarificationQuestion = async (req, res) => {
  const data = questionUpdateSchema.parse(req.body);

  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const item = project.clarificationQuestions.id(req.params.itemId);

  if (!item) {
    throw new AppError('Clarification question not found.', 404);
  }

  if (data.question !== undefined) item.question = data.question;
  if (data.answer !== undefined) item.answer = data.answer;
  if (data.completed !== undefined) item.completed = data.completed;

  await project.save();

  res.status(200).json({
    success: true,
    clarificationQuestions: project.clarificationQuestions,
  });
};

const deleteClarificationQuestion = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const item = project.clarificationQuestions.id(req.params.itemId);

  if (!item) {
    throw new AppError('Clarification question not found.', 404);
  }

  item.deleteOne();
  await project.save();

  res.status(200).json({
    success: true,
    clarificationQuestions: project.clarificationQuestions,
  });
};

// --------------------------------------------------
// GENERATE UI
// --------------------------------------------------

const approveAndGenerateUI = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const existingActiveJob = await UIGenerationJob.findOne({
    projectId: project._id,
    status: { $in: UIGenerationJob.ACTIVE_STATUSES },
  });

  if (existingActiveJob) {
    return res.status(200).json({
      success: true,
      duplicatePrevented: true,
      job: existingActiveJob,
      message: 'A UI generation job is already in progress for this project.',
    });
  }

  project.approvedRequirements = project.freelancerEditedRequirements.map((r) => ({
    category: r.category,
    description: r.description,
    completed: r.completed,
  }));

  project.approvedDeliverables = project.deliverables.map(
    (d) => d.description
  );

  project.clarificationAnswers = project.clarificationQuestions
    .filter((q) => q.answer && q.answer.trim().length > 0)
    .map((q) => ({
      question: q.question,
      answer: q.answer.trim(),
    }));

  project.requirementsApprovedAt = new Date();
  project.projectStatus = 'Approved for UI Generation';

  await project.save();

  const idempotencyKey = `${project._id.toString()}-${crypto.randomUUID()}`;

  const job = await UIGenerationJob.create({
    projectId: project._id,
    triggeredBy: req.user._id,
    idempotencyKey,
    status: 'Approved for UI Generation',
    statusMessage:
      'Approved requirements snapshotted. Dispatching to n8n UI generation workflow...',
  });

  triggerUIGenerationWebhook(project, job)
    .then(async (result) => {
      if (!result.triggered) {
        await UIGenerationJob.findOneAndUpdate(
          { _id: job._id, status: 'Approved for UI Generation' },
          {
            $set: {
              status: 'Failed',
              errorMessage: result.reason,
              completedAt: new Date(),
            },
          }
        );

        await Project.findOneAndUpdate(
          { _id: project._id, projectStatus: 'Approved for UI Generation' },
          { $set: { projectStatus: 'Failed' } }
        );
      } else {
        await UIGenerationJob.findOneAndUpdate(
          { _id: job._id, status: 'Approved for UI Generation' },
          {
            $set: {
              status: 'Generating Prompt',
              statusMessage: 'n8n workflow triggered. Generating UI prompt...',
            },
          }
        );

        await Project.findOneAndUpdate(
          { _id: project._id, projectStatus: 'Approved for UI Generation' },
          { $set: { projectStatus: 'Generating Prompt' } }
        );
      }
    })
    .catch(async (err) => {
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to reach n8n UI generation webhook.';

      await UIGenerationJob.findOneAndUpdate(
        {
          _id: job._id,
          status: {
            $in: ['Approved for UI Generation', 'Generating Prompt'],
          },
        },
        {
          $set: {
            status: 'Failed',
            errorMessage,
            completedAt: new Date(),
          },
        }
      );

      await Project.findOneAndUpdate(
        {
          _id: project._id,
          projectStatus: {
            $in: ['Approved for UI Generation', 'Generating Prompt'],
          },
        },
        { $set: { projectStatus: 'Failed' } }
      );
    });

  res.status(202).json({
    success: true,
    job,
    message: 'UI generation started.',
  });
};

// --------------------------------------------------
// GENERATION STATUS
// --------------------------------------------------

const getGenerationStatus = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const latestJob = await UIGenerationJob.findOne({
    projectId: project._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    projectStatus: project.projectStatus,
    job: latestJob,
  });
};

// --------------------------------------------------
// APPROVE PREVIEW
// --------------------------------------------------

const approvePreview = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const latestJob = await UIGenerationJob.findOne({
    projectId: project._id,
  }).sort({ createdAt: -1 });

  if (!latestJob || !latestJob.previewUrl) {
    throw new AppError(
      'No generated preview URL is available to approve.',
      400
    );
  }

  latestJob.status = 'Approved';
  await latestJob.save();

  project.projectStatus = 'Approved';
  await project.save();

  res.status(200).json({
    success: true,
    project,
    job: latestJob,
  });
};

// --------------------------------------------------
// SHARE WITH CLIENT
// --------------------------------------------------

const shareWithClient = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const latestJob = await UIGenerationJob.findOne({
    projectId: project._id,
  }).sort({ createdAt: -1 });

  if (!latestJob || !latestJob.previewUrl) {
    throw new AppError(
      'A generated preview URL is required before sharing with the client.',
      400
    );
  }

  if (
    latestJob.status !== 'Approved' &&
    project.projectStatus !== 'Approved' &&
    project.projectStatus !== 'Shared with Client'
  ) {
    throw new AppError(
      'Please approve the preview before sharing it with the client.',
      400
    );
  }

  let share = await ProjectShare.findOne({
    projectId: project._id,
  });

  if (!share) {
    share = await ProjectShare.create({
      projectId: project._id,
      jobId: latestJob._id,
      shareToken: crypto.randomBytes(24).toString('hex'),
      isActive: true,
      approvedAt: new Date(),
      previewUrl: latestJob.previewUrl,
      generatedPages: latestJob.generatedPages || [],
    });
  } else {
    share.jobId = latestJob._id;
    share.isActive = true;
    share.approvedAt = new Date();
    share.previewUrl = latestJob.previewUrl;
    share.generatedPages = latestJob.generatedPages || [];

    await share.save();
  }

  project.projectStatus = 'Shared with Client';
  await project.save();

  res.status(200).json({
    success: true,
    share,
    projectStatus: project.projectStatus,
  });
};

// --------------------------------------------------
// REVOKE CLIENT SHARE
// --------------------------------------------------

const revokeShareWithClient = async (req, res) => {
  const project = await getFreelancerOwnedProject(
    req.params.id,
    req.user._id
  );

  const share = await ProjectShare.findOne({
    projectId: project._id,
    isActive: true,
  });

  if (!share) {
    throw new AppError(
      'No active share link found for this project.',
      404
    );
  }

  share.isActive = false;
  await share.save();

  if (project.projectStatus === 'Shared with Client') {
    project.projectStatus = 'Approved';
    await project.save();
  }

  res.status(200).json({
    success: true,
    message: 'Client share link revoked.',
    projectStatus: project.projectStatus,
  });
};

// --------------------------------------------------
// PUBLIC SHARED PREVIEW
// --------------------------------------------------

const getPublicSharedPreview = async (req, res) => {
  const share = await ProjectShare.findOne({
    shareToken: req.params.token,
    isActive: true,
  }).lean();

  if (!share) {
    throw new AppError(
      'Shared preview link not found or no longer active.',
      404
    );
  }

  const project = await Project.findById(share.projectId)
    .select('projectName clientName approvedDeliverables projectStatus createdAt')
    .lean();

  if (!project) {
    throw new AppError('Associated project not found.', 404);
  }

  res.status(200).json({
    success: true,
    preview: {
      projectName: project.projectName,
      clientName: project.clientName,
      previewUrl: share.previewUrl,
      generatedPages: share.generatedPages,
      approvedDeliverables: project.approvedDeliverables || [],
      approvedAt: share.approvedAt,
      projectStatus: project.projectStatus,
    },
  });
};

// --------------------------------------------------
// EXPORTS
// --------------------------------------------------

module.exports = {
  createProject,
  retryRequirementAnalysis,
  getClientProjects,
  getFreelancerProjects,
  getProjectById,
  updateProjectMeta,
  addRequirement,
  updateRequirement,
  deleteRequirement,
  addDeliverable,
  updateDeliverable,
  deleteDeliverable,
  addClarificationQuestion,
  updateClarificationQuestion,
  deleteClarificationQuestion,
  approveAndGenerateUI,
  getGenerationStatus,
  approvePreview,
  shareWithClient,
  revokeShareWithClient,
  getPublicSharedPreview,
};
