# BriefReady — AI-Powered Project Clarification & UI Generation Platform

BriefReady is a full-stack SaaS platform that helps freelancers clarify client requirements, manage an interactive approval checklist, automatically generate React UI code via n8n + Gemini, deploy isolated previews, and share approved preview links with clients.

---

## Architecture Overview

1. **Frontend (`frontend/`)**: React 19 + Vite + Tailwind CSS v4 + React Router + Axios + Lucide React.
2. **Backend (`backend/`)**: Node.js + Express 5 + MongoDB Atlas (Mongoose) + JWT + bcryptjs + Zod.
3. **Automation (`n8n/`)**: Two separate n8n workflows:
   - **Workflow 1 (`workflow-1-requirement-analysis.json`)**: Analyzes the client brief via Gemini API into `confirmedRequirements`, `unclearRequirements`, `missingRequirements`, `deliverables`, and `clarificationQuestions`.
   - **Workflow 2 (`workflow-2-ui-generation.json`)**: Converts approved requirements, deliverables, clarification answers, and notes into React + Vite code via Gemini API, validates the generated project structure, deploys to Vercel's isolated preview environment, and posts the live preview URL back to Express.

---

## Local Development Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:
- `PORT=3000` (or `5000`)
- `MONGO_URI` / `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Strong random secret for signing JWTs
- `WEBHOOK_SECRET` — Shared secret for verifying n8n callbacks (`x-webhook-secret`)
- `FRONTEND_URL=http://localhost:5173`
- `BACKEND_CALLBACK_URL=http://localhost:3000` (or public ngrok/Render URL for n8n callbacks)
- `N8N_REQUIREMENT_ANALYSIS_WEBHOOK_URL` — Webhook URL from n8n Workflow 1
- `N8N_UI_GENERATION_WEBHOOK_URL` — Webhook URL from n8n Workflow 2

Run backend:
```bash
npm run dev
```

Run backend unit tests:
```bash
npm test
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Set `VITE_API_URL=http://localhost:3000/api` (matching your backend port) in `frontend/.env`, then run:
```bash
npm run dev
```

### 3. n8n Workflows Setup

1. Open your n8n Community Edition instance.
2. Import `n8n/workflow-1-requirement-analysis.json` and `n8n/workflow-2-ui-generation.json`.
3. Set n8n environment variables:
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `PREVIEW_DEPLOYMENT_API_KEY`: Your Vercel API token for isolated preview deployments
4. Activate both workflows and copy their Production Webhook URLs into `backend/.env`.

---

## Production Deployment

1. **Database**: Create a MongoDB Atlas cluster and obtain `MONGO_URI`.
2. **Backend (Render)**: Deploy `backend/` using `render.yaml` (`npm install`, `npm start`, health check `/api/health`).
3. **Frontend (Vercel)**: Deploy `frontend/` with Root Directory `frontend`, `VITE_API_URL=https://<your-render-backend>.onrender.com/api`, and `frontend/vercel.json` for SPA routing.
4. **n8n**: Host n8n Community Edition (Render/Railway/Docker) with `GEMINI_API_KEY` and `PREVIEW_DEPLOYMENT_API_KEY` configured.
