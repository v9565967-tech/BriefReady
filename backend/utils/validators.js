const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  role: z.enum(['client', 'freelancer'], {
    error: 'Role must be either client or freelancer',
  }),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const createProjectSchema = z.object({
  projectName: z.string().trim().min(2, 'Project name is required').max(160),
  clientName: z.string().trim().min(2, 'Client name is required').max(120).optional(),
  clientEmail: z.string().trim().email('Valid client email is required').toLowerCase().optional(),
  originalBrief: z.string().trim().min(10, 'Project brief must be at least 10 characters').max(15000),
  referenceLinks: z
    .array(z.string().trim().url('Reference links must be valid URLs'))
    .max(10)
    .optional()
    .default([]),
});

const requirementItemInputSchema = z.object({
  category: z.enum(['confirmed', 'unclear', 'missing']),
  description: z.string().trim().min(2, 'Description is required').max(1000),
  completed: z.boolean().optional().default(false),
});

const requirementUpdateSchema = z.object({
  category: z.enum(['confirmed', 'unclear', 'missing']).optional(),
  description: z.string().trim().min(2).max(1000).optional(),
  completed: z.boolean().optional(),
});

const deliverableInputSchema = z.object({
  description: z.string().trim().min(2, 'Deliverable description is required').max(1000),
  completed: z.boolean().optional().default(false),
});

const deliverableUpdateSchema = z.object({
  description: z.string().trim().min(2).max(1000).optional(),
  completed: z.boolean().optional(),
});

const questionInputSchema = z.object({
  question: z.string().trim().min(2, 'Question is required').max(1000),
  answer: z.string().trim().max(3000).optional().default(''),
  completed: z.boolean().optional().default(false),
});

const questionUpdateSchema = z.object({
  question: z.string().trim().min(2).max(1000).optional(),
  answer: z.string().trim().max(3000).optional(),
  completed: z.boolean().optional(),
});

const updateProjectMetaSchema = z.object({
  projectNotes: z.string().max(10000).optional(),
  projectStatus: z
    .enum([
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
    ])
    .optional(),
});

const requirementAnalysisCallbackSchema = z.object({
  projectId: z.string().min(1),
  requestId: z.string().optional(),
  confirmedRequirements: z.array(z.string()).default([]),
  unclearRequirements: z.array(z.string()).default([]),
  missingRequirements: z.array(z.string()).default([]),
  deliverables: z.array(z.string()).default([]),
  clarificationQuestions: z.array(z.string()).default([]),
  error: z.string().optional(),
});

const uiGenerationCallbackSchema = z.object({
  projectId: z.string().min(1),
  jobId: z.string().optional(),
  generationStatus: z.enum(['ready', 'failed', 'Ready for Review', 'Failed']),
  previewUrl: z.string().optional().default(''),
  generatedPages: z.array(z.string()).optional().default([]),
  deploymentId: z.string().optional().default(''),
  message: z.string().optional().default(''),
  errorMessage: z.string().optional().default(''),
});

const uiGenerationStatusCallbackSchema = z.object({
  projectId: z.string().min(1),
  jobId: z.string().optional(),
  status: z.enum(['Generating Prompt', 'Generating UI', 'Deploying Preview', 'Failed']),
  message: z.string().optional().default(''),
});

module.exports = {
  registerSchema,
  loginSchema,
  createProjectSchema,
  requirementItemInputSchema,
  requirementUpdateSchema,
  deliverableInputSchema,
  deliverableUpdateSchema,
  questionInputSchema,
  questionUpdateSchema,
  updateProjectMetaSchema,
  requirementAnalysisCallbackSchema,
  uiGenerationCallbackSchema,
  uiGenerationStatusCallbackSchema,
};
