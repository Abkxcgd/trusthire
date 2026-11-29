import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

type SemanticTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const TONE_MAP: Record<string, { tone: SemanticTone; label: string }> = {
  verified: { tone: 'success', label: 'Demo Verified' },
  approved: { tone: 'success', label: 'Demo Approved' },
  active: { tone: 'success', label: 'Active' },
  resolved_confirmed: { tone: 'danger', label: 'Confirmed (Demo)' },
  confirmed: { tone: 'danger', label: 'Confirmed (Demo)' },
  pending: { tone: 'warning', label: 'Pending' },
  submitted: { tone: 'warning', label: 'Submitted' },
  under_review: { tone: 'info', label: 'Under Review' },
  appeal_pending: { tone: 'warning', label: 'Appeal Pending' },
  appealed: { tone: 'warning', label: 'Appealed' },
  flagged: { tone: 'danger', label: 'Flagged' },
  rejected: { tone: 'danger', label: 'Rejected' },
  revoked: { tone: 'neutral', label: 'Revoked' },
  expired: { tone: 'neutral', label: 'Expired' },
  resolved_dismissed: { tone: 'neutral', label: 'Dismissed' },
  overturned: { tone: 'neutral', label: 'Overturned' },
  unsubmitted: { tone: 'neutral', label: 'Unsubmitted' },
};

const TONE_STYLES: Record<SemanticTone, string> = {
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  warning:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
  danger:
    'border-red-200 bg-red-50 text-red-800 dark:border-red-800/70 dark:bg-red-950/60 dark:text-red-300',
  info:
    'border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-800/70 dark:bg-cyan-950/60 dark:text-cyan-300',
  neutral:
    'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function StatusIndicator({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const entry = TONE_MAP[status.toLowerCase()] || {
    tone: 'neutral' as const,
    label: status,
  };

  const Icon =
    entry.tone === 'success'
      ? CheckCircle2
      : entry.tone === 'warning'
      ? Clock
      : entry.tone === 'danger'
      ? status.toLowerCase() === 'flagged' || status.toLowerCase() === 'confirmed'
        ? ShieldAlert
        : XCircle
      : AlertTriangle;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0',
        TONE_STYLES[entry.tone],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{entry.label}</span>
    </span>
  );
}
