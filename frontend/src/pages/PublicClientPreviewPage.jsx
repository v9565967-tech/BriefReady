import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ExternalLink, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import api from '../api/client';

export default function PublicClientPreviewPage() {
  const { token } = useParams();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/share/${token}`)
      .then((res) => setPreview(res.data.preview))
      .catch((err) => {
        setError(
          err.response?.data?.message ||
            'This preview link is invalid or has expired.'
        );
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !preview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center shadow-xs">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Preview Unavailable</h1>
          <p className="text-sm text-slate-600 mt-2">{error}</p>
          <Link
            to="/"
            className="mt-6 inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            Go to BriefReady
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
              BR
            </div>
            <div>
              <span className="font-semibold text-slate-900 block leading-none">
                {preview.projectName}
              </span>
              <span className="text-xs text-slate-500">
                Approved Preview for {preview.clientName}
              </span>
            </div>
          </div>

          <a
            href={preview.previewUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            Open Live Preview
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {preview.approvedDeliverables?.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Included Project Deliverables
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {preview.approvedDeliverables.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 rounded-xl p-2.5 border border-slate-100"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs text-slate-600 font-mono truncate">
              {preview.previewUrl}
            </span>
            {preview.generatedPages?.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5">
                {preview.generatedPages.map((p, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-600"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
          <iframe
            src={preview.previewUrl}
            title={preview.projectName}
            className="w-full h-[680px] border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </div>
      </main>
    </div>
  );
}
