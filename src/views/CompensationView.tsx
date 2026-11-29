import React, { useEffect, useState } from 'react';
import {
  Eye,
  Lock,
  Plus,
  ShieldCheck,
  ShieldOff,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label } from '@/src/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/controls';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { AlertBanner, FieldError } from '@/src/components/AlertBanner';

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function CompensationView() {
  const {
    user,
    getVisibleCompensations,
    getVisibleConsents,
    getVisibleOffers,
    getVerifiedHrDirectory,
    grantConsent,
    revokeConsent,
    recordHrCompensationView,
  } = useAuth();

  const compensations = getVisibleCompensations();
  const consents = getVisibleConsents();
  const offers = getVisibleOffers();
  const hrUsers = getVerifiedHrDirectory();

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [grantOpen, setGrantOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState(offers[0]?.id || '');
  const [selectedHrId, setSelectedHrId] = useState(hrUsers[0]?.id || '');
  const [purpose, setPurpose] = useState('Competing offer benchmarking (Demo)');
  const [expiresAt, setExpiresAt] = useState('2026-12-31');

  const [purposeError, setPurposeError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role === 'hr' && compensations.length > 0) {
      recordHrCompensationView();
    }
  }, [user?.role, user?.id, compensations.length, recordHrCompensationView]);

  if (!user) return null;

  const activeOfferId = selectedOfferId || offers[0]?.id || '';
  const activeHrId = selectedHrId || hrUsers[0]?.id || '';

  const handleGrantConsent = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (purpose.trim().length < 5) {
      setPurposeError('Provide a sharing purpose of at least 5 characters.');
      return;
    }
    setPurposeError(null);
    try {
      grantConsent({
        offerId: activeOfferId,
        hrProfileId: activeHrId,
        purpose,
        expiresAt: expiresAt ? `${expiresAt}T23:59:59Z` : null,
      });
      setGrantOpen(false);
      setSuccessMsg('Sharing consent granted in localStorage. Revocable immediately.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grant consent.');
    }
  };

  const handleRevoke = (consentId: string) => {
    setError(null);
    try {
      revokeConsent(consentId);
      setSuccessMsg('Consent revoked immediately. HR access removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revoke consent.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Compensation &amp; Consent Sharing (Demo)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user.role === 'candidate'
              ? 'Your demo compensation breakdown is private by default. Grant or revoke HR access with full local audit history.'
              : user.role === 'hr'
              ? 'You can only view compensation details where a candidate granted active consent.'
              : 'Private compensation figures are restricted to owning candidates and consented verified HR users.'}
          </p>
        </div>
        {user.role === 'candidate' && (
          <Button
            variant="cyan"
            disabled={offers.length === 0 || hrUsers.length === 0}
            onClick={() => setGrantOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Grant HR Access
          </Button>
        )}
      </div>

      <AlertBanner tone="error" message={error} />
      <AlertBanner tone="success" message={successMsg} />

      {/* Compensation Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {user.role === 'hr'
            ? 'Candidate-Shared Compensation (Active Consent Only)'
            : user.role === 'admin'
            ? 'Private Compensation Isolation'
            : 'Private Compensation Breakdowns'}
        </h2>
        {compensations.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <Lock className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-500 mb-2" aria-hidden="true" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {user.role === 'hr'
                  ? 'No candidates have granted you active compensation consent right now.'
                  : user.role === 'admin'
                  ? 'Private salary figures are intentionally withheld from Admin governance accounts. Audit consent permissions below.'
                  : 'No compensation records found. Upload an offer letter to store a private demo breakdown.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {compensations.map((comp) => (
              <Card key={comp.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle>{comp.employerName}</CardTitle>
                      <CardDescription>
                        {comp.roleTitle}
                        {comp.candidateName ? ` · ${comp.candidateName}` : ''}
                      </CardDescription>
                    </div>
                    {comp.offerStatus && <StatusIndicator status={comp.offerStatus} />}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-950/60">
                    <div>
                      <div className="text-[11px] text-slate-500">Base Salary</div>
                      <div className="font-mono text-sm font-semibold tabular-nums">
                        {formatMoney(comp.baseSalary, comp.currency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Variable Bonus</div>
                      <div className="font-mono text-sm font-semibold tabular-nums">
                        {formatMoney(comp.variableBonus, comp.currency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Annual Equity</div>
                      <div className="font-mono text-sm font-semibold tabular-nums">
                        {formatMoney(comp.equityValue, comp.currency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-cyan-700 dark:text-cyan-400 font-medium">
                        Total Annual CTC
                      </div>
                      <div className="font-mono text-base font-bold tabular-nums text-cyan-700 dark:text-cyan-400">
                        {formatMoney(comp.totalCtc, comp.currency)}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Benefits:{' '}
                    </span>
                    {comp.benefitsSummary}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Lock className="h-3.5 w-3.5 text-cyan-600" />
                    <span>Private by default · Stored locally in browser</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Consent Ledger */}
      <Card>
        <CardHeader>
          <CardTitle>Consent Permissions & Access History</CardTitle>
          <CardDescription>
            Tracks every consent grant, revocation timestamp, and HR viewing event.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {consents.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No sharing consents recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {consents.map((c) => (
                <div key={c.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {c.hrName}
                        </span>
                        <span className="text-xs text-slate-500">· {c.hrCompanyName}</span>
                        <StatusIndicator status={c.status} />
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Offer <span className="font-mono">{c.offerReferenceCode}</span> (
                        {c.employerName}) · Purpose: {c.purpose}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        <span>Granted: {new Date(c.grantedAt).toLocaleString()}</span>
                        {c.expiresAt && (
                          <>
                            <span>·</span>
                            <span>Expires: {new Date(c.expiresAt).toLocaleDateString()}</span>
                          </>
                        )}
                        {c.revokedAt && (
                          <>
                            <span>·</span>
                            <span className="text-red-600 dark:text-red-400">
                              Revoked: {new Date(c.revokedAt).toLocaleString()}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {c.status === 'active' &&
                      (user.role === 'candidate' || user.role === 'admin') && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRevoke(c.id)}
                        >
                          <ShieldOff className="h-3.5 w-3.5" />
                          Revoke Access
                        </Button>
                      )}
                  </div>

                  {c.accessHistory.length > 0 && (
                    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/60">
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <Eye className="h-3.5 w-3.5 text-cyan-600" />
                        Access History ({c.accessHistory.length})
                      </div>
                      <div className="space-y-1">
                        {c.accessHistory.map((acc) => (
                          <div
                            key={acc.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500"
                          >
                            <span>
                              {acc.hrName} — {acc.context}
                            </span>
                            <span className="font-mono tabular-nums">
                              {new Date(acc.accessedAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grant Consent Modal */}
      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grant Compensation Sharing Consent (Demo)</DialogTitle>
            <DialogDescription>
              Select a verified demo HR professional. You can revoke consent anytime.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleGrantConsent} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="consent-offer">Offer Record</Label>
              <Select value={activeOfferId} onValueChange={setSelectedOfferId}>
                <SelectTrigger id="consent-offer" aria-label="Offer Record">
                  <SelectValue placeholder="Select offer" />
                </SelectTrigger>
                <SelectContent>
                  {offers.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.offerReferenceCode} — {o.declaredEmployer}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="consent-hr">Verified Demo HR Recipient</Label>
              <Select value={activeHrId} onValueChange={setSelectedHrId}>
                <SelectTrigger id="consent-hr" aria-label="Verified Demo HR Recipient">
                  <SelectValue placeholder="Select verified HR" />
                </SelectTrigger>
                <SelectContent>
                  {hrUsers.map((hr) => (
                    <SelectItem key={hr.id} value={hr.id}>
                      {hr.fullName} ({hr.companyName || 'Demo HR'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="consent-purpose">Sharing Purpose</Label>
              <Input
                id="consent-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                aria-invalid={Boolean(purposeError)}
                aria-describedby={purposeError ? 'consent-purpose-err' : undefined}
              />
              <FieldError id="consent-purpose-err" message={purposeError ?? undefined} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="consent-exp">Access Expiration Date</Label>
              <Input
                id="consent-exp"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <UserCheck className="h-4 w-4 text-cyan-700 dark:text-cyan-400 shrink-0" aria-hidden="true" />
              <span>Recipient access events are logged in localStorage audit history.</span>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setGrantOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Grant Consent
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
