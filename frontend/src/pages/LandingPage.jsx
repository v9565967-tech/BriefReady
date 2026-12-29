import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  Sparkles,
  FileSearch,
  Share2,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  const dashboardPath =
    user?.role === 'freelancer' ? '/freelancer/dashboard' : '/client/dashboard';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
              BR
            </div>
            <span className="font-semibold text-lg tracking-tight text-slate-900">
              BriefReady
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-indigo-50/50 via-white to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-medium mb-6">
            <Workflow className="w-3.5 h-3.5" />
            Structured Client Clarification & Automated UI Previews
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-slate-900 leading-[1.1] max-w-3xl mx-auto">
            Turn messy client briefs into{' '}
            <span className="text-indigo-600">approved requirements</span> and live UI previews.
          </h1>

          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            BriefReady replaces ad-hoc chat threads with a structured workflow: AI extracts
            confirmed, unclear, and missing requirements, freelancers review an editable
            checklist, and n8n automatically generates and deploys an interactive React preview.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 shadow-sm transition-all"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-all"
            >
              Sign In to Workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Workflow Steps */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Built for how freelancers actually ship
          </h2>
          <p className="mt-3 text-slate-600">
            No copy-pasting prompts between tools. Every step is tracked, editable, and
            approved inside one workspace.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <FileSearch className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">
              1. AI Brief Clarification
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Clients submit their project brief once. Workflow 1 analyzes it with Gemini to
              separate Confirmed, Unclear, and Missing requirements without inventing scope.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <CheckSquare className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">
              2. Interactive Checklist Review
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Freelancers edit requirements, add deliverables, record clarification answers,
              and track completion independently from AI classification.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">
              3. One-Click UI Generation
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Click <strong>Create UI</strong> to trigger Workflow 2. n8n generates React
              code, validates structure, deploys an isolated preview, and reports status live.
            </p>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Freelancer Approval Gate</h3>
              <p className="mt-1 text-sm text-slate-600">
                Inspect every generated page and preview URL before approving. Internal
                freelancer notes and raw AI analysis stay private.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Secure Client Preview Links</h3>
              <p className="mt-1 text-sm text-slate-600">
                Generate a token-protected share link for your client showing only the
                approved preview, deliverables, and pages.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        BriefReady — AI-Powered Project Clarification & Automated UI Generation Platform
      </footer>
    </div>
  );
}
