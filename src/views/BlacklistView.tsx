import React, { useState } from 'react';
import { FileCheck2, Gavel, Scale, Search, ShieldBan } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label, Textarea } from '@/src/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import type { BlacklistRecord } from '@/src/types/trusthire';

export function BlacklistView() {
  const {
    user,
    getVisibleBlacklist,
    appealBlacklistRecord,
    resolveBlacklistAppeal,
  } = useAuth();

  const records = getVisibleBlacklist();
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [appealTarget, setAppealTarget] = useState<BlacklistRecord | null>(null);
  const [appealReason, setAppealReason] = useState('');

  const [adminTarget, setAdminTarget] = useState<BlacklistRecord | null>(null);
  const [adminDecision, setAdminDecision] = useState<'uphold' | 'overturn'>('uphold');
  const [adminNotes, setAdminNotes] = useState('');

  if (!user) return null;

  const filtered = records.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.entityName.toLowerCase().includes(q) ||
      r.identifier.toLowerCase().includes(q) ||
      r.findingsSummary.toLowerCase().includes(q) ||
      r.sourceReportCode.toLowerCase().includes(q)
    );
  });

  const handleAppealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealTarget) return;
    setError(null);
    try {
      appealBlacklistRecord(appealTarget.id, appealReason);
      setAppealTarget(null);
      setAppealReason('');
      setSuccessMsg('DEMO MODE: Appeal submitted for simulated Admin review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Appeal failed.');
    }
  };

  const handleAdminResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminTarget) return;
    setError(null);
    try {
      resolveBlacklistAppeal(adminTarget.id, adminDecision, adminNotes);
      setAdminTarget(null);
      setAdminNotes('');
      setSuccessMsg(`DEMO MODE: Appeal ruling (${adminDecision}) recorded.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resolution failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Evidence-Based Demo Blacklist
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Simulated registry of fictional entities requiring evidence and admin review, with an
            appeal &amp; correction workflow.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search demo entity, domain..."
            className="pl-9"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <strong>DEMO MODE Policy:</strong> All entries below are fictional sample records. In this
        workflow, unverified reports never appear on the blacklist, and every entry supports formal
        appeals and overturning.
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ShieldBan className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm text-slate-500">No demo blacklist records match your query.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => (
            <Card key={rec.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <CardTitle>{rec.entityName}</CardTitle>
                      <StatusIndicator status={rec.status} />
                    </div>
                    <CardDescription className="mt-1">
                      {rec.entityType} · Identifier:{' '}
                      <span className="font-mono">{rec.identifier}</span> · Source:{' '}
                      <span className="font-mono">{rec.sourceReportCode}</span>
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {rec.status === 'confirmed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAppealTarget(rec)}
                      >
                        <Scale className="h-3.5 w-3.5" />
                        Submit Appeal
                      </Button>
                    )}
                    {user.role === 'admin' && rec.status === 'appeal_pending' && (
                      <Button
                        size="sm"
                        variant="cyan"
                        onClick={() => setAdminTarget(rec)}
                      >
                        <Gavel className="h-3.5 w-3.5" />
                        Resolve Appeal
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {rec.findingsSummary}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    {rec.evidenceCount} demo evidence file{rec.evidenceCount === 1 ? '' : 's'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Reviewed by {rec.confirmedByName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(rec.confirmedAt).toLocaleDateString()}
                  </span>
                </div>

                {rec.appealReason && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
                    <span className="font-semibold text-amber-900 dark:text-amber-200">
                      Appeal Statement:{' '}
                    </span>
                    {rec.appealReason}
                  </div>
                )}

                {rec.appealResolutionNotes && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                    <span className="font-semibold">Appeal Ruling (Demo): </span>
                    {rec.appealResolutionNotes}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Submit Appeal Dialog */}
      <Dialog open={appealTarget !== null} onOpenChange={(o) => !o && setAppealTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Appeal Demo Blacklist Record</DialogTitle>
            <DialogDescription>
              {appealTarget?.entityName} ({appealTarget?.sourceReportCode})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAppealSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bl-appeal">Correction Context (min 15 chars)</Label>
              <Textarea
                id="bl-appeal"
                required
                minLength={15}
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                placeholder="Explain why this simulated record should be corrected or overturned..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAppealTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan">
                Submit Appeal
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Admin Resolve Appeal Dialog */}
      <Dialog open={adminTarget !== null} onOpenChange={(o) => !o && setAdminTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Blacklist Appeal (Demo)</DialogTitle>
            <DialogDescription>
              {adminTarget?.entityName} — {adminTarget?.appealReason}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdminResolve} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdminDecision('uphold')}
                className={`rounded-lg border py-2.5 text-xs font-semibold cursor-pointer ${
                  adminDecision === 'uphold'
                    ? 'border-red-600 bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                Uphold Entry
              </button>
              <button
                type="button"
                onClick={() => setAdminDecision('overturn')}
                className={`rounded-lg border py-2.5 text-xs font-semibold cursor-pointer ${
                  adminDecision === 'overturn'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                Overturn &amp; Remove
              </button>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adm-bl-notes">Resolution Rationale (min 8 chars)</Label>
              <Textarea
                id="adm-bl-notes"
                required
                minLength={8}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAdminTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan">
                Confirm Ruling
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
