const express = require('express');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const {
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
} = require('../controllers/projectController');

const router = express.Router();

router.use(authenticate);

// Client routes
router.post('/', authorizeRoles('client', 'freelancer'), createProject);
router.get('/client', authorizeRoles('client'), getClientProjects);

// Freelancer routes
router.get('/', authorizeRoles('freelancer'), getFreelancerProjects);
router.post('/:id/retry-analysis', authorizeRoles('freelancer'), retryRequirementAnalysis);
router.patch('/:id', authorizeRoles('freelancer'), updateProjectMeta);

// Checklist management (Freelancer)
router.post('/:id/requirements', authorizeRoles('freelancer'), addRequirement);
router.patch('/:id/requirements/:itemId', authorizeRoles('freelancer'), updateRequirement);
router.delete('/:id/requirements/:itemId', authorizeRoles('freelancer'), deleteRequirement);

router.post('/:id/deliverables', authorizeRoles('freelancer'), addDeliverable);
router.patch('/:id/deliverables/:itemId', authorizeRoles('freelancer'), updateDeliverable);
router.delete('/:id/deliverables/:itemId', authorizeRoles('freelancer'), deleteDeliverable);

router.post('/:id/questions', authorizeRoles('freelancer'), addClarificationQuestion);
router.patch('/:id/questions/:itemId', authorizeRoles('freelancer'), updateClarificationQuestion);
router.delete('/:id/questions/:itemId', authorizeRoles('freelancer'), deleteClarificationQuestion);

// UI Generation, Preview Approval & Sharing (Freelancer)
router.post('/:id/generate-ui', authorizeRoles('freelancer'), approveAndGenerateUI);
router.get('/:id/generation-status', authorizeRoles('freelancer'), getGenerationStatus);
router.post('/:id/approve-preview', authorizeRoles('freelancer'), approvePreview);
router.post('/:id/share', authorizeRoles('freelancer'), shareWithClient);
router.delete('/:id/share', authorizeRoles('freelancer'), revokeShareWithClient);

// Shared detail route (Client gets client-safe view, Freelancer gets full view)
router.get('/:id', authorizeRoles('client', 'freelancer'), getProjectById);

module.exports = router;
