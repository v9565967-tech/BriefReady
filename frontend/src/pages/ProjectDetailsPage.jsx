import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckSquare,
  Sparkles,
  RefreshCw,
  Loader2,
  ExternalLink,
  AlertTriangle,
  Save,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import FreelancerLayout from '../components/FreelancerLayout';
import StatusBadge from '../components/StatusBadge';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const toast = useToast();

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data.project);
      setNotes(res.data.project.projectNotes || '');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id]);

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const res = await api.patch(`/projects/${id}`, { projectNotes: notes });
      setProject((prev) => ({ ...prev, projectNotes: res.data.project.projectNotes }));
      toast.success('Project notes saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleRetryAnalysis = async () => {
    setRetrying(true);
    try {
      const res = await api.post(`/projects/${id}/retry-analysis`);
      setProject((prev) => ({ ...prev, ...res.data.project }));
      toast.info('Requirement analysis workflow re-triggered.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to trigger analysis.');
    } finally {
      setRetrying(false);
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

  const ai = project.aiAnalysis || {};

  return (
    <FreelancerLayout projectId={id}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">{project.projectName}</h1>
              <StatusBadge status={project.projectStatus} />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Client: {project.clientName} ({project.clientEmail})
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to={`/freelancer/projects/${id}/checklist`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              <CheckSquare className="w-4 h-4" />
              Open Checklist
            </Link>
            <Link
              to={`/freelancer/projects/${id}/generate`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              <Sparkles className="w-4 h-4" />
              Create UI
            </Link>
          </div>
        </div>

        {project.analysisError && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Requirement Analysis Notice
                </p>
                <p className="text-sm text-amber-800 mt-0.5">{project.analysisError}</p>
              </div>
            </div>
            <button
              onClick={handleRetryAnalysis}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
              Retry Analysis
            </button>
          </div>
        )}

        {/* Original Client Brief */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Original Client Brief (Preserved)
          </h2>
          <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
            {project.originalBrief}
          </p>
          {project.referenceLinks?.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500 mb-2">Reference Links</p>
              <div className="flex flex-wrap gap-2">
                {project.referenceLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline bg-indigo-50 px-2.5 py-1 rounded-lg"
                  >
                    {link}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Raw AI Analysis Snapshot */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Original AI Analysis Snapshot
            </h2>
            {!ai.analyzedAt && (
              <button
                onClick={handleRetryAnalysis}
                disabled={retrying}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
                Run / Retry AI Analysis
              </button>
            )}
          </div>

          {!ai.analyzedAt ? (
            <p className="text-sm text-slate-500">
              AI analysis has not completed yet. Once Workflow 1 finishes, the raw analysis
              will appear here and populate your editable checklist.
            </p>
          ) : (
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-4">
                <h3 className="font-semibold text-emerald-900 mb-2">
                  Confirmed ({ai.confirmedRequirements?.length || 0})
                </h3>
                <ul className="list-disc pl-4 space-y-1 text-emerald-800 text-xs">
                  {ai.confirmedRequirements?.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4">
                <h3 className="font-semibold text-amber-900 mb-2">
                  Unclear ({ai.unclearRequirements?.length || 0})
                </h3>
                <ul className="list-disc pl-4 space-y-1 text-amber-800 text-xs">
                  {ai.unclearRequirements?.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-rose-50/60 border border-rose-200 p-4">
                <h3 className="font-semibold text-rose-900 mb-2">
                  Missing ({ai.missingRequirements?.length || 0})
                </h3>
                <ul className="list-disc pl-4 space-y-1 text-rose-800 text-xs">
                  {ai.missingRequirements?.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Freelancer Internal Notes */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Internal Freelancer Notes (Private)
            </h2>
            <button
              onClick={handleSaveNotes}
              disabled={savingNotes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-60"
            >
              {savingNotes ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Notes
            </button>
          </div>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add internal architecture notes, client call takeaways, or UI preferences..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </section>
      </div>
    </FreelancerLayout>
  );
}
