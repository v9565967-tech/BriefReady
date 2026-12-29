import { Loader2 } from 'lucide-react';

const STATUS_STYLES = {
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  'Analyzing Requirements': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Requirements Ready': 'bg-sky-50 text-sky-700 border-sky-200',
  'Awaiting Freelancer Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Approved for UI Generation': 'bg-violet-50 text-violet-700 border-violet-200',
  'Generating Prompt': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Generating UI': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Deploying Preview': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Ready for Review': 'bg-teal-50 text-teal-800 border-teal-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Shared with Client': 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

const ANIMATED_STATUSES = new Set([
  'Analyzing Requirements',
  'Approved for UI Generation',
  'Generating Prompt',
  'Generating UI',
  'Deploying Preview',
]);

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const isAnimating = ANIMATED_STATUSES.has(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${style}`}
    >
      {isAnimating && <Loader2 className="w-3 h-3 animate-spin" />}
      {status}
    </span>
  );
}
