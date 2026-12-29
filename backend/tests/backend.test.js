const test = require('node:test');
const assert = require('node:assert/strict');
const { validateGeneratedProjectFiles } = require('../utils/generatedCodeValidator');
const {
  registerSchema,
  createProjectSchema,
  requirementAnalysisCallbackSchema,
  uiGenerationCallbackSchema,
} = require('../utils/validators');

test('validateGeneratedProjectFiles accepts valid React + Vite file map', () => {
  const result = validateGeneratedProjectFiles({
    'package.json': JSON.stringify({
      name: 'generated-preview',
      scripts: { build: 'vite build' },
      dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
    }),
    'index.html': '<!doctype html><html><body><div id="root"></div></body></html>',
    'src/main.jsx': 'import React from "react";',
    'src/App.jsx': 'export default function App() { return <div>Hello</div>; }',
    'src/pages/Home.jsx': 'export default function Home() { return <main />; }',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.ok(result.pages.includes('pages/Home.jsx'));
});

test('validateGeneratedProjectFiles rejects missing package.json and forbidden patterns', () => {
  const result = validateGeneratedProjectFiles({
    'index.html': '<html></html>',
    'src/App.jsx': 'const k = process.env.JWT_SECRET; eval("x");',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('package.json')));
  assert.ok(result.errors.some((e) => e.includes('Forbidden pattern')));
});

test('Zod validators enforce required fields and roles', () => {
  const validUser = registerSchema.parse({
    name: 'Alice Dev',
    email: 'ALICE@Example.com',
    password: 'password123',
    role: 'freelancer',
  });
  assert.equal(validUser.email, 'alice@example.com');

  assert.throws(() =>
    registerSchema.parse({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
      role: 'admin',
    })
  );

  const validProject = createProjectSchema.parse({
    projectName: 'Acme SaaS Portal',
    originalBrief: 'Build a customer onboarding portal with billing and dashboard.',
  });
  assert.equal(validProject.projectName, 'Acme SaaS Portal');
});

test('Webhook callback schemas validate requirement analysis and UI generation payloads', () => {
  const analysis = requirementAnalysisCallbackSchema.parse({
    projectId: '65f1234567890abcdef12345',
    confirmedRequirements: ['User authentication'],
    unclearRequirements: ['Payment gateway choice'],
    missingRequirements: ['Brand color palette'],
    deliverables: ['Responsive React web app'],
    clarificationQuestions: ['Do you prefer Stripe or LemonSqueezy?'],
  });
  assert.equal(analysis.confirmedRequirements.length, 1);

  const uiCallback = uiGenerationCallbackSchema.parse({
    projectId: '65f1234567890abcdef12345',
    generationStatus: 'ready',
    previewUrl: 'https://preview-abc123.vercel.app',
    generatedPages: ['Home', 'Pricing', 'Dashboard'],
  });
  assert.equal(uiCallback.generationStatus, 'ready');
});
