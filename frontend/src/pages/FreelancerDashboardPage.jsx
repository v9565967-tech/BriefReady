import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  Loader2,
  ExternalLink,
  CheckSquare,
  Sparkles,
  FileText,
  RefreshCw,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import FreelancerLayout from '../components/FreelancerLayout';
import StatusBadge from '../components/StatusBadge';

const STATUS_OPTIONS = [
  'All',
  'Pending',
  'Analyzing Requirements',
  'Awaiting Freelancer Review',
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
  'Ready for Review',
  'Approved',
  'Shared with Client',
  'Failed',
];

export default function FreelancerDashboardPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const toast = useToast();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects', {
        params: {
          q: search || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
        },
      });
      setProjects(res.data.projects || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const stats = {
    total: projects.length,
    awaitingReview: projects.filter((p) => p.projectStatus === 'Awaiting Freelancer Review').length,
    readyOrShared: projects.filter((p) =>
      ['Ready for Review', 'Approved', 'Shared with Client'].includes(p.projectStatus)
    ).length,
    inProgress: projects.filter((p) =>
      ['Analyzing Requirements', 'Approved for UI Generation', 'Generating Prompt', 'Generating UI', 'Deploying Preview'].includes(
        p.projectStatus
      )
    ).length,
  };

  return (
    <FreelancerLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Freelancer Dashboard</h1>
            <p className="text-sm text-slate-600 mt-1">
              Review AI-analyzed client briefs, manage checklists, and generate live UI previews.
            </p>
          </div>
          <button
            onClick={fetchProjects}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 self-start"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">Total Projects</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-amber-600">Awaiting Review</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.awaitingReview}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-indigo-600">AI / UI Running</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.inProgress}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-medium text-emerald-600">Previews Ready / Shared</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.readyOrShared}</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search project, client, or email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <div className="relative sm:w-64">
            <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Project List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-slate-900 font-semibold">No matching projects found</p>
            <p className="text-sm text-slate-500 mt-1">
              Projects submitted by clients will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {projects.map((project) => {
              const hasAnalysis = Boolean(project.aiAnalysis?.analyzedAt);
              const previewUrl = project.latestJob?.previewUrl;

              return (
                <div
                  key={project._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Link
                          to={`/freelancer/projects/${project._id}`}
                          className="text-lg font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
                        >
                          {project.projectName}
                        </Link>
                        <StatusBadge status={project.projectStatus} />
                      </div>
                      <p className="text-sm text-slate-600 break-words">
                        Client: <span className="font-medium text-slate-800">{project.clientName}</span>{' '}
                        <span className="break-all">({project.clientEmail})</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                        <span>
                          Analysis:{' '}
                          <strong className={hasAnalysis ? 'text-emerald-700' : 'text-amber-700'}>
                            {hasAnalysis ? 'Completed' : project.projectStatus === 'Analyzing Requirements' ? 'Running' : 'Pending'}
                          </strong>
                        </span>
                        <span>
                          Checklist Items: <strong>{project.freelancerEditedRequirements?.length || 0}</strong>
                        </span>
                        <span>
                          UI Job:{' '}
                          <strong>{project.latestJob?.status || 'Not Started'}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        to={`/freelancer/projects/${project._id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Details
                      </Link>
                      <Link
                        to={`/freelancer/projects/${project._id}/checklist`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        Review Checklist
                      </Link>
                      <Link
                        to={`/freelancer/projects/${project._id}/generate`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Create UI
                      </Link>
                      {previewUrl && (
                        <Link
                          to={`/freelancer/projects/${project._id}/preview`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Preview
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </FreelancerLayout>
  );
}
