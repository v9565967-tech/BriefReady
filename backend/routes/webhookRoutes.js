const express = require('express');
const { verifyWebhookSecret } = require('../middlewares/authMiddleware');
const {
  handleRequirementAnalysisCallback,
  handleUIGenerationStatusCallback,
  handleUIGenerationCallback,
} = require('../controllers/webhookController');

const router = express.Router();

router.use(verifyWebhookSecret);

router.post('/requirement-analysis', handleRequirementAnalysisCallback);
router.post('/ui-generation-status', handleUIGenerationStatusCallback);
router.post('/ui-generation', handleUIGenerationCallback);

module.exports = router;
