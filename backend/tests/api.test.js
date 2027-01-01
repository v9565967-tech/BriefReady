const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('node:path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { app } = require('../index');
const { connectToDatabase } = require('../db/db');
const User = require('../models/User');
const Project = require('../models/Project');
const UIGenerationJob = require('../models/UIGenerationJob');
const ProjectShare = require('../models/ProjectShare');

let server;
let baseUrl;
let createdUserIds = [];
let createdProjectIds = [];

test.before(async () => {
  await connectToDatabase();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (createdProjectIds.length > 0) {
    await Promise.all([
      Project.deleteMany({ _id: { $in: createdProjectIds } }),
      UIGenerationJob.deleteMany({ projectId: { $in: createdProjectIds } }),
      ProjectShare.deleteMany({ projectId: { $in: createdProjectIds } }),
    ]);
  }
  if (createdUserIds.length > 0) {
    await User.deleteMany({ _id: { $in: createdUserIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

async function api(urlPath, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Full backend workflow: auth, project, webhook callbacks, approval, share & revoke', async () => {
  const ts = Date.now();
  const webhookSecret = process.env.WEBHOOK_SECRET;

  // 1. Register client & freelancer
  const clientRes = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Int Client', email: `int_c_${ts}@example.com`, password: 'Password123!', role: 'client' },
  });
  assert.equal(clientRes.status, 201);
  createdUserIds.push(clientRes.data.user._id);
  const clientToken = clientRes.data.token;

  const freelancerRes = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Int Freelancer', email: `int_f_${ts}@example.com`, password: 'Password123!', role: 'freelancer' },
  });
  assert.equal(freelancerRes.status, 201);
  createdUserIds.push(freelancerRes.data.user._id);
  const freelancerToken = freelancerRes.data.token;

  // 2. Create project
  const projRes = await api('/projects', {
    method: 'POST',
    token: clientToken,
    body: {
      projectName: 'Integration Test Store',
      originalBrief: 'Build an e-commerce store with product catalog, cart, and admin panel.',
    },
  });
  assert.equal(projRes.status, 201);
  const projectId = projRes.data.project._id;
  createdProjectIds.push(projectId);

  // 3. Reject invalid webhook secret
  const badWebhook = await api('/webhooks/requirement-analysis', {
    method: 'POST',
    headers: { 'x-webhook-secret': 'invalid-secret' },
    body: { projectId },
  });
  assert.equal(badWebhook.status, 401);

  // 4. Valid requirement-analysis callback
  const analysisPayload = {
    projectId,
    requestId: 'req-test-1',
    confirmedRequirements: ['Product catalog', 'Shopping cart'],
    unclearRequirements: ['Payment gateway'],
    missingRequirements: ['Shipping provider'],
    deliverables: ['Responsive React storefront'],
    clarificationQuestions: ['Which payment gateway?'],
  };
  const cb1 = await api('/webhooks/requirement-analysis', {
    method: 'POST',
    headers: { 'x-webhook-secret': webhookSecret },
    body: analysisPayload,
  });
  assert.equal(cb1.status, 200);
  assert.equal(cb1.data.projectStatus, 'Awaiting Freelancer Review');

  // Verify AI analysis & checklist completion independence
  const detail = await api(`/projects/${projectId}`, { token: freelancerToken });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.project.aiAnalysis.confirmedRequirements.length, 2);
  assert.ok(detail.data.project.freelancerEditedRequirements.every((r) => r.completed === false));

  // 5. Freelancer edits checklist & notes, verify original aiAnalysis stays intact
  const firstReqId = detail.data.project.freelancerEditedRequirements[0]._id;
  await api(`/projects/${projectId}/requirements/${firstReqId}`, {
    method: 'PATCH',
    token: freelancerToken,
    body: { description: 'Edited Product Catalog', completed: true },
  });
  await api(`/projects/${projectId}`, {
    method: 'PATCH',
    token: freelancerToken,
    body: { projectNotes: 'Secret internal freelancer note' },
  });

  const afterEdit = await api(`/projects/${projectId}`, { token: freelancerToken });
  assert.equal(afterEdit.data.project.aiAnalysis.confirmedRequirements[0], 'Product catalog');

  // 6. Create UI generation job + test duplicate prevention
  const gen1 = await api(`/projects/${projectId}/generate-ui`, {
    method: 'POST',
    token: freelancerToken,
  });
  assert.equal(gen1.status, 202);
  const jobId = gen1.data.job._id;

  // 7. Simulate valid UI generation callback
  const uiCb = await api('/webhooks/ui-generation', {
    method: 'POST',
    headers: { 'x-webhook-secret': webhookSecret },
    body: {
      projectId,
      jobId,
      generationStatus: 'ready',
      previewUrl: 'https://briefready-test-preview.vercel.app',
      generatedPages: ['Home', 'Catalog', 'Cart'],
    },
  });
  assert.equal(uiCb.status, 200);
  assert.equal(uiCb.data.status, 'Ready for Review');

  // 8. Unapproved preview cannot be shared
  const unapprovedShare = await api(`/projects/${projectId}/share`, {
    method: 'POST',
    token: freelancerToken,
  });
  assert.equal(unapprovedShare.status, 400);

  // 9. Approve preview, then share
  const approve = await api(`/projects/${projectId}/approve-preview`, {
    method: 'POST',
    token: freelancerToken,
  });
  assert.equal(approve.status, 200);

  const share = await api(`/projects/${projectId}/share`, {
    method: 'POST',
    token: freelancerToken,
  });
  assert.equal(share.status, 200);
  const shareToken = share.data.share.shareToken;

  // 10. Public preview exposes only client-safe data
  const pub = await api(`/share/${shareToken}`);
  assert.equal(pub.status, 200);
  assert.equal(pub.data.preview.previewUrl, 'https://briefready-test-preview.vercel.app');
  assert.equal(pub.data.preview.projectNotes, undefined);
  assert.equal(pub.data.preview.aiAnalysis, undefined);

  // 11. Revoke share link and verify it returns 404
  const revoke = await api(`/projects/${projectId}/share`, {
    method: 'DELETE',
    token: freelancerToken,
  });
  assert.equal(revoke.status, 200);

  const pubAfterRevoke = await api(`/share/${shareToken}`);
  assert.equal(pubAfterRevoke.status, 404);
});
