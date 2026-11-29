import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  FilePlus2,
  Lock,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { VerificationChart } from '@/src/components/VerificationChart';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import type { NavTab } from '@/src/components/AppShell';

export function DashboardView({
  onNavigate,
}: {
  onNavigate: (tab: NavTab) => void;
}) {
  const { user, getDashboardData } = useAuth();

  if (!user) return null;
  const data = getDashboardData();
  const s = data.stats;

  const roleHeadings = {
    candidate: {
      title: 'Candidate Offer & Privacy Dashboard (Demo)',
      subtitle:
        'Upload offer letters for Web Crypto SHA-256 duplicate checks and manage consent-gated salary sharing.',
      primaryLabel: 'Upload Offer Letter',
      primaryTab: 'offers' as NavTab,
    },
    hr: {
      title: 'HR Verification & Consent Workspace (Demo)',
      subtitle:
        'Review candidate-shared compensation strictly under active consent and manage demo company affiliation.',
      primaryLabel: 'View Shared Compensation',
      primaryTab: 'compensation' as NavTab,
    },
    company: {
      title: 'Company Offer & Brand Protection Dashboard (Demo)',
      subtitle:
        'Simulate confirmation of offers naming your demo organization, authorize HR reps, and respond to reports.',
      primaryLabel: 'Review Offer Queue',
      primaryTab: 'offers' as NavTab,
    },
    admin: {
      title: 'Admin Fraud Investigation & Governance (Demo)',
      subtitle:
        'Inspect simulated offers, investigate fraud reports & evidence, manage blacklist appeals, and review audit logs.',
      primaryLabel: 'Investigate Fraud Reports',
      primaryTab: 'reports' as NavTab,
    },
  }[user.role];

  const kpis = [
    {
      label: 'Total Submitted Offers',
      value: s.totalOffers,
      sub: `${s.rejectedOffers} rejected (demo)`,
      icon: FilePlus2,
      tab: 'offers' as NavTab,
    },
    {
      label: 'Demo Verified (Simulated)',
      value: s.verifiedOffers,
      sub: 'Simulated employer/admin review',
      icon: CheckCircle2,
      tab: 'offers' as NavTab,
    },
    {
      label: 'Pending Verifications',
      value: s.pendingOffers,
      sub: `${s.flaggedOffers} flagged by demo screening`,
      icon: Clock,
      tab: 'offers' as NavTab,
    },
    {
      label:
        user.role === 'admin'
          ? 'Fraud Reports'
          : user.role === 'company'
          ? 'Org Fraud Reports'
          : 'Active Salary Consents',
      value:
        user.role === 'admin' || user.role === 'company'
          ? s.fraudReports
          : s.activeConsents,
      sub:
        user.role === 'admin'
          ? `${s.confirmedBlacklist} demo blacklist entries`
          : user.role === 'company'
          ? 'Disputes & brand impersonation'
          : 'Private by default',
      icon: user.role === 'admin' || user.role === 'company' ? ShieldAlert : Lock,
      tab: (user.role === 'admin' || user.role === 'company' ? 'reports' : 'compensation') as NavTab,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {roleHeadings.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {roleHeadings.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {user.role === 'hr' && <StatusIndicator status={user.hrVerificationStatus} />}
          <Button variant="cyan" onClick={() => onNavigate(roleHeadings.primaryTab)}>
            {roleHeadings.primaryLabel}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {user.role === 'hr' && user.hrVerificationStatus !== 'verified' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <span>
            Your demo HR affiliation status is <strong>{user.hrVerificationStatus}</strong>. Only
            verified HR profiles can receive candidate salary sharing consents.
          </span>
          <Button size="sm" variant="outline" onClick={() => onNavigate('governance')}>
            Manage Affiliation
          </Button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.tab)}
              aria-label={`${kpi.label}: ${kpi.value}. ${kpi.sub}. Open section`}
              className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-cyan-600/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500/50 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {kpi.label}
                </span>
                <Icon className="h-4 w-4 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              </div>
              <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {kpi.sub}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Verification Statistics (Demo Simulation)</CardTitle>
            <CardDescription>
              Simulated monthly offer review volume and automated discrepancy screening.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <VerificationChart data={data.monthlySeries} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Recent Activity &amp; Audit History</CardTitle>
            <CardDescription>
              Local browser activity log persisted in localStorage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.recentActivities.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-600 dark:text-slate-400">
                No recent audit events recorded for this role.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentActivities.slice(0, 5).map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-cyan-800 dark:text-cyan-400">
                        {act.action}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                      {act.details}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-400">Flagged Documents</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">
                {s.flaggedOffers}
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => onNavigate('offers')}>
              Inspect
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Demo Blacklist Entities
              </div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {s.confirmedBlacklist}
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => onNavigate('blacklist')}>
              <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
              Registry
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {user.role === 'company' ? 'Demo Governance' : 'Report Fraudulent Offer'}
              </div>
              <div className="mt-1 text-sm font-semibold">
                {user.role === 'company' ? 'Manage HR & Verification' : 'Submit Demo Report'}
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onNavigate(user.role === 'company' ? 'governance' : 'reports')
              }
            >
              {user.role === 'company' ? (
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Open
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
