const axios = require('axios');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const postWithRetry = async (url, payload, headers = {}, maxRetries = 2) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        timeout: 15000,
      });
      return response.data;
    } catch (err) {
      lastError = err;
      const status = err.response?.status;
      const isRetryable = !status || status >= 500 || status === 429;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await sleep(500 * Math.pow(2, attempt));
    }
  }
  throw lastError;
};

const getCallbackBaseUrl = () => {
  const base = process.env.BACKEND_CALLBACK_URL || `http://localhost:${process.env.PORT || 5000}`;
  return base.replace(/\/+$/, '');
};

const triggerRequirementAnalysisWebhook = async (project, requestId) => {
  const webhookUrl = process.env.N8N_REQUIREMENT_ANALYSIS_WEBHOOK_URL;
  if (!webhookUrl) {
    return {
      triggered: false,
      reason:
        'N8N_REQUIREMENT_ANALYSIS_WEBHOOK_URL is not configured. Add it to backend/.env to enable automatic requirement analysis.',
    };
  }

  const payload = {
    projectId: project._id.toString(),
    requestId,
    clientName: project.clientName,
    clientEmail: project.clientEmail,
    projectName: project.projectName,
    originalBrief: project.originalBrief,
    projectDescription: project.originalBrief,
    referenceLinks: project.referenceLinks || [],
    callbackUrl: `${getCallbackBaseUrl()}/api/webhooks/requirement-analysis`,
    webhookSecret: process.env.WEBHOOK_SECRET || '',
  };

  await postWithRetry(webhookUrl, payload, {
    'x-webhook-secret': process.env.WEBHOOK_SECRET || '',
  });

  return { triggered: true };
};

const triggerUIGenerationWebhook = async (project, job) => {
  const webhookUrl = process.env.N8N_UI_GENERATION_WEBHOOK_URL;
  if (!webhookUrl) {
    return {
      triggered: false,
      reason:
        'N8N_UI_GENERATION_WEBHOOK_URL is not configured. Add it to backend/.env to enable automatic UI generation and preview deployment.',
    };
  }

  const payload = {
    projectId: project._id.toString(),
    jobId: job._id.toString(),
    idempotencyKey: job.idempotencyKey,
    projectName: project.projectName,
    approvedRequirements: project.approvedRequirements || [],
    approvedDeliverables: project.approvedDeliverables || [],
    clarificationAnswers: project.clarificationAnswers || [],
    projectNotes: project.projectNotes || '',
    statusCallbackUrl: `${getCallbackBaseUrl()}/api/webhooks/ui-generation-status`,
    callbackUrl: `${getCallbackBaseUrl()}/api/webhooks/ui-generation`,
    webhookSecret: process.env.WEBHOOK_SECRET || '',
  };

  await postWithRetry(webhookUrl, payload, {
    'x-webhook-secret': process.env.WEBHOOK_SECRET || '',
  });

  return { triggered: true };
};

module.exports = {
  triggerRequirementAnalysisWebhook,
  triggerUIGenerationWebhook,
};
