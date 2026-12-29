import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import FreelancerLayout from '../components/FreelancerLayout';
import StatusBadge from '../components/StatusBadge';

const ACTIVE_STATUSES = new Set([
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
]);

const PIPELINE_STEPS = [
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
  'Ready for Review',
];

export default function UIGenerationPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const toast = useToast();

  const fetchData = async () => {
    try {
      const [projRes, statusRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/generation-status`),
      ]);
      setProject(projRes.data.project);
      setJob(statusRes.data.job);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load UI generation state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  // Poll every 3 seconds while a generation job is active
  useEffect(() => {
    const currentStatus = job?.status || project?.projectStatus;
    if (!ACTIVE_STATUSES.has(currentStatus)) return;

    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/projects/${id}/generation-status`);
        setJob(res.data.job);
        setProject((prev) => (prev ? { ...prev, projectStatus: res.data.projectStatus } : prev));
      } catch {
        // Ignore transient polling errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [id, job?.status, project?.projectStatus]);

  const handleCreateUI = async () => {
    setTriggering(true);
    try {
      const res = await api.post(`/projects/${id}/generate-ui`);
      setJob(res.data.job);
      setProject((prev) =>
        prev ? { ...prev, projectStatus: res.data.job.status } : prev
      );
      if (res.data.duplicatePrevented) {
        toast.info('A UI generation job is already running for this project.');
      } else {
        toast.success('UI generation workflow started!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start UI generation.');
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <FreelancerLayout projectId={id}>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        </div>
      </FreelancerLayout>
    );
  }

  if (!project) return null;

  const isRunning = ACTIVE_STATUSES.has(job?.status);
  const isReady = job?.status === 'Ready for Review' || job?.status === 'Approved';
  const isFailed = job?.status === 'Failed';
  const currentStepIndex = PIPELINE_STEPS.indexOf(job?.status);

  const reqs = project.freelancerEditedRequirements || [];
  const deliverables = project.deliverables || [];
  const answeredQuestions = (project.clarificationQuestions || []).filter(
    (q) => q.answer && q.answer.trim().length > 0
  );

  return (
    <FreelancerLayout projectId={id}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">Automatic UI Generation</h1>
              <StatusBadge status={job?.status || project.projectStatus} />
            </div>
            <p className="text-sm text-slate-600 mt-1">{project.projectName}</p>
          </div>
        </div>

        {/* Approved Context Summary */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Payload Ready for n8n Workflow 2
          </h2>
          <p className="text-sm text-slate-600">
            Clicking <strong>Create UI</strong> snapshots your edited requirements,
            deliverables, clarification answers, and notes, then automatically triggers
            Gemini code generation and isolated preview deployment.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Requirements</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{reqs.length}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {reqs.filter((r) => r.completed).length} marked completed
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Deliverables</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{deliverables.length}</p>
              <p className="text-xs text-slate-500 mt-0.5">Included in UI scope</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Clarification Answers</p>
              <p className="text-xl font-bold text-slate-900 mt-1">
                {answeredQuestions.length}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Resolved client details</p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={handleCreateUI}
              disabled={triggering || isRunning}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 shadow-sm transition-all"
            >
              {triggering || isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isRunning ? 'Generation in Progress...' : 'Starting...'}
                </>
              ) : isReady || isFailed ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Regenerate UI
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Create UI
                </>
              )}
            </button>

            {isReady && (
              <Link
                to={`/freelancer/projects/${id}/preview`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                Inspect Generated Preview
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Live Generation Progress */}
        {job && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Generation Pipeline Status
              </h3>
              <span className="text-xs text-slate-400">
                Job ID: {job._id.slice(-8)}
              </span>
            </div>

            <div className="space-y-2.5">
              {PIPELINE_STEPS.map((step, idx) => {
                const done =
                  isReady || (currentStepIndex !== -1 && idx < currentStepIndex);
                const active = !isFailed && job.status === step && !isReady;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-3 rounded-xl px-4 py-2.5 border text-sm ${
                      done
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : active
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-medium'
                        : 'bg-slate-50 border-slate-100 text-slate-400'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : active ? (
                      <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>

            {job.statusMessage && !isFailed && (
              <p className="text-xs text-slate-600 pt-1">{job.statusMessage}</p>
            )}

            {isFailed && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-rose-900">
                    UI Generation Failed
                  </p>
                  <p className="text-sm text-rose-800 mt-1">
                    {job.errorMessage || 'An error occurred during generation or deployment.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </FreelancerLayout>
  );
}
