import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ExternalLink,
  CheckCircle2,
  Share2,
  RefreshCw,
  Copy,
  Loader2,
  MonitorPlay,
  Ban,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import FreelancerLayout from '../components/FreelancerLayout';
import StatusBadge from '../components/StatusBadge';

export default function GeneratedPreviewPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const toast = useToast();

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data.project);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load preview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id]);

  const handleApprovePreview = async () => {
    setApproving(true);
    try {
      const res = await api.post(`/projects/${id}/approve-preview`);
      setProject((prev) => ({
        ...prev,
        projectStatus: res.data.project.projectStatus,
        latestJob: res.data.job,
      }));
      toast.success('Preview approved! You can now share it with the client.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve preview.');
    } finally {
      setApproving(false);
    }
  };

  const handleShareWithClient = async () => {
    setSharing(true);
    try {
      const res = await api.post(`/projects/${id}/share`);
      setProject((prev) => ({
        ...prev,
        projectStatus: res.data.projectStatus,
        share: res.data.share,
      }));
      toast.success('Client preview link generated and shared!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to share preview.');
    } finally {
      setSharing(false);
    }
  };

  const handleRevokeShare = async () => {
    try {
      const res = await api.delete(`/projects/${id}/share`);
      setProject((prev) => ({
        ...prev,
        projectStatus: res.data.projectStatus,
        share: null,
      }));
      toast.info('Client share link revoked.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to revoke share link.');
    }
  };

  const copyShareLink = () => {
    if (!project?.share?.shareToken) return;
    const url = `${window.location.origin}/preview/${project.share.shareToken}`;
    navigator.clipboard.writeText(url);
    toast.success('Shareable client link copied to clipboard!');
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

  const job = project.latestJob;
  const previewUrl = job?.previewUrl;
  const isApproved =
    job?.status === 'Approved' ||
    project.projectStatus === 'Approved' ||
    project.projectStatus === 'Shared with Client';

  const shareUrl = project.share?.shareToken
    ? `${window.location.origin}/preview/${project.share.shareToken}`
    : '';

  return (
    <FreelancerLayout projectId={id}>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">Generated UI Preview</h1>
              <StatusBadge status={project.projectStatus} />
            </div>
            <p className="text-sm text-slate-600 mt-1">{project.projectName}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/freelancer/projects/${id}/generate`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Regenerate
            </Link>

            {previewUrl && !isApproved && (
              <button
                onClick={handleApprovePreview}
                disabled={approving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
              >
                {approving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Approve Preview
              </button>
            )}

            {previewUrl && (
              <button
                onClick={handleShareWithClient}
                disabled={sharing || !isApproved}
                title={
                  !isApproved
                    ? 'Approve the preview first before sharing with client'
                    : 'Generate client share link'
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {sharing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                Share with Client
              </button>
            )}
          </div>
        </div>

        {shareUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Client Share Link Active
              </p>
              <p className="text-sm text-emerald-900 truncate font-mono mt-0.5">
                {shareUrl}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={copyShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-medium hover:bg-emerald-100"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800"
              >
                Open
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={handleRevokeShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50"
              >
                <Ban className="w-3.5 h-3.5" />
                Revoke
              </button>
            </div>
          </div>
        )}

        {!previewUrl ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <MonitorPlay className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-slate-900">
              No UI preview deployed yet
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              Trigger UI generation from the UI Generation page to build and deploy an
              isolated React preview.
            </p>
            <Link
              to={`/freelancer/projects/${id}/generate`}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              Go to UI Generation
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">Deployed Preview URL</p>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-indigo-600 hover:underline inline-flex items-center gap-1.5 truncate"
                >
                  {previewUrl}
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
              {job.generatedPages?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {job.generatedPages.map((page, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {page}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs text-slate-500 font-mono truncate max-w-md">
                    {previewUrl}
                  </span>
                </div>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                >
                  Open in New Tab
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={previewUrl}
                title="Generated UI Preview"
                className="w-full h-[640px] border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              />
            </div>
          </div>
        )}
      </div>
    </FreelancerLayout>
  );
}
