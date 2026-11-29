import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FileUp,
  Fingerprint,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { getPreviewUrl } from '@/src/lib/demoEngine';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label, Textarea } from '@/src/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import { AlertBanner, FieldError } from '@/src/components/AlertBanner';
import { DocumentPreviewFrame } from '@/src/components/DocumentPreviewFrame';
import { validateOfferUploadFields, type FieldErrors } from '@/src/lib/validation';
import type { Offer, OfferStatus } from '@/src/types/trusthire';

export function OffersView() {
  const { user, getVisibleOffers, uploadOffer, uploadSampleOffer, reviewOffer } = useAuth();
  const offers = getVisibleOffers();

  const [filter, setFilter] = useState<'all' | OfferStatus>('all');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(
    offers[0]?.id || null
  );
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [employerName, setEmployerName] = useState('');
  const [offerReferenceCode, setOfferReferenceCode] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [issueDate, setIssueDate] = useState('2026-11-20');
  const [startDate, setStartDate] = useState('2027-01-05');
  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [baseSalary, setBaseSalary] = useState('150000');
  const [variableBonus, setVariableBonus] = useState('15000');
  const [equityValue, setEquityValue] = useState('25000');
  const [currency, setCurrency] = useState('USD');
  const [benefitsSummary, setBenefitsSummary] = useState('Health, Dental, 401(k) Match');
  const [uploadFieldErrors, setUploadFieldErrors] = useState<FieldErrors>({});
  const [uploadModalError, setUploadModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Review modal state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<OfferStatus>('verified');
  const [reviewReason, setReviewReason] = useState('');
  const [reviewFieldError, setReviewFieldError] = useState<string | null>(null);

  // Full document preview modal
  const [previewOffer, setPreviewOffer] = useState<Offer | null>(null);

  if (!user) return null;

  const selectedOffer =
    offers.find((o) => o.id === selectedOfferId) || offers[0] || null;
  const selectedPreviewUrl = selectedOffer
    ? getPreviewUrl(selectedOffer.id, selectedOffer.filePreviewUrl)
    : undefined;

  const canUpload = ['candidate', 'hr', 'admin'].includes(user.role);
  const canVerifySelected =
    selectedOffer &&
    (user.role === 'admin' ||
      (user.role === 'company' && user.companyId && selectedOffer.companyId === user.companyId) ||
      (user.role === 'hr' &&
        user.hrVerificationStatus === 'verified' &&
        user.companyId &&
        selectedOffer.companyId === user.companyId));

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadModalError(null);
    setError(null);

    const nextErrors = validateOfferUploadFields({
      file,
      employerName,
      offerReferenceCode,
      roleTitle,
      issueDate,
      startDate,
      recruiterEmail,
      baseSalary: Number(baseSalary),
      variableBonus: Number(variableBonus),
      equityValue: Number(equityValue),
    });
    setUploadFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !file) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await uploadOffer({
        file,
        employerName,
        offerReferenceCode,
        roleTitle,
        issueDate,
        startDate,
        recruiterEmail,
        baseSalary: Number(baseSalary) || 0,
        variableBonus: Number(variableBonus) || 0,
        equityValue: Number(equityValue) || 0,
        currency,
        benefitsSummary,
      });
      setUploadOpen(false);
      setFile(null);
      setUploadFieldErrors({});
      setSelectedOfferId(created.id);
      setSuccessMsg(
        `DEMO MODE: Uploaded ${created.offerReferenceCode} (Web Crypto SHA-256: ${created.fileSha256.slice(0, 14)}...).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setUploadModalError(msg);
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSampleUpload = async (preset: 'clean' | 'duplicate' | 'tampered') => {
    setSubmitting(true);
    setError(null);
    try {
      const created = await uploadSampleOffer(preset);
      setSelectedOfferId(created.id);
      setSuccessMsg(
        `DEMO MODE: Sample (${preset}) hashed with Web Crypto SHA-256 (${created.fileSha256.slice(0, 12)}...) -> ${created.status}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sample test failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    setError(null);
    if (reviewReason.trim().length < 5) {
      setReviewFieldError('Provide a rationale of at least 5 characters.');
      return;
    }
    setReviewFieldError(null);
    try {
      const updated = reviewOffer(selectedOffer.id, reviewStatus, reviewReason);
      setReviewOpen(false);
      setReviewReason('');
      setSuccessMsg(
        `DEMO MODE (Simulated): Updated ${updated.offerReferenceCode} status to ${updated.status}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.');
    }
  };

  const handleDownloadReport = (offer: Offer) => {
    const lines = [
      'TRUSTHIRE DEMO VERIFICATION SUMMARY (SIMULATED — NOT REAL CERTIFICATION)',
      '========================================================================',
      `Generated: ${new Date().toISOString()}`,
      `Offer ID: ${offer.offerReferenceCode}`,
      `Simulated Status: ${offer.status.toUpperCase()}`,
      `Employer (Demo): ${offer.declaredEmployer}`,
      `Candidate: ${offer.candidateName}`,
      `Role Title: ${offer.roleTitle}`,
      `Recruiter Email: ${offer.recruiterEmail || 'Not Provided'}`,
      `Issue Date: ${offer.issueDate} | Start Date: ${offer.startDate}`,
      `File Name: ${offer.fileName} (${offer.mimeType})`,
      `Web Crypto SHA-256 Digest: ${offer.fileSha256}`,
      `Duplicate Detected: ${offer.isDuplicate ? 'YES' : 'NO'}`,
      '',
      'SIMULATED CONSISTENCY CHECKS:',
      ...offer.consistencyFlags.map(
        (c) => `- [${c.passed ? 'PASS' : 'FLAG'}] ${c.label}: ${c.detail}`
      ),
      '',
      'DEMO REVIEW HISTORY:',
      ...offer.verificationHistory.map(
        (h) =>
          `- ${h.createdAt} | ${h.reviewerName} (${h.reviewerRole}) -> ${h.newStatus.toUpperCase()}: ${h.reason}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TrustHire_Demo_Report_${offer.offerReferenceCode}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOffers =
    filter === 'all' ? offers : offers.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Offer Letter Verification (Demo Mode)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Web Crypto API SHA-256 duplicate detection, PDF/image preview, and clearly labelled
            simulated verification.
          </p>
        </div>
        {canUpload && (
          <Button
            variant="cyan"
            onClick={() => {
              setUploadFieldErrors({});
              setUploadModalError(null);
              setUploadOpen(true);
            }}
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            Upload Offer Letter
          </Button>
        )}
      </div>

      <AlertBanner tone="error" message={error} />
      <AlertBanner tone="success" message={successMsg} />

      {canUpload && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
            <div className="text-xs text-slate-700 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">
                DEMO MODE Quick Scenarios:
              </strong>{' '}
              Test Web Crypto SHA-256 duplicate detection and simulated fraud screening.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={submitting}
                onClick={() => handleSampleUpload('clean')}
              >
                Test Clean Offer
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={submitting}
                onClick={() => handleSampleUpload('duplicate')}
              >
                Test SHA-256 Duplicate
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={submitting}
                onClick={() => handleSampleUpload('tampered')}
              >
                Test Suspicious Offer
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Segmented Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter offers by verification status"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
        >
          {(['all', 'pending', 'verified', 'flagged', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={filter === st}
              onClick={() => setFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-700 cursor-pointer ${
                filter === st
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
          {filteredOffers.length} demo record{filteredOffers.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 overflow-hidden">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <CardTitle>Submitted Demo Offers</CardTitle>
          </CardHeader>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[680px] overflow-y-auto">
            {filteredOffers.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500">No offers match this filter.</p>
              </div>
            ) : (
              filteredOffers.map((offer) => {
                const isSelected = selectedOffer?.id === offer.id;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setSelectedOfferId(offer.id)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-50/70 dark:bg-cyan-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {offer.declaredEmployer}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {offer.roleTitle}
                        </div>
                      </div>
                      <StatusIndicator status={offer.status} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{offer.offerReferenceCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(offer.createdAt).toLocaleDateString()}</span>
                      {offer.isDuplicate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-red-600 dark:text-red-400">
                            Duplicate SHA-256
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          {!selectedOffer ? (
            <CardContent className="py-16 text-center text-sm text-slate-500">
              Select an offer record to inspect its Web Crypto SHA-256 fingerprint, document
              preview, and simulated verification checks.
            </CardContent>
          ) : (
            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {selectedOffer.declaredEmployer}
                    </h2>
                    <StatusIndicator status={selectedOffer.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {selectedOffer.roleTitle} · Candidate: {selectedOffer.candidateName}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{selectedOffer.offerReferenceCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>DEMO MODE · Simulated Result (Not Real Verification)</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedPreviewUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewOffer(selectedOffer)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Full Preview
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownloadReport(selectedOffer)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Report
                  </Button>
                  {canVerifySelected && (
                    <Button
                      size="sm"
                      variant="cyan"
                      onClick={() => {
                        setReviewStatus('verified');
                        setReviewOpen(true);
                      }}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Demo Review
                    </Button>
                  )}
                </div>
              </div>

              {/* Metadata + SHA-256 */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-400">Recruiter Contact</span>
                  <div className="font-mono text-slate-900 dark:text-slate-100">
                    {selectedOffer.recruiterEmail || 'Not specified'}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-600 dark:text-slate-400">Issue / Start Dates</span>
                  <div className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedOffer.issueDate} → {selectedOffer.startDate}
                  </div>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                    <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                    Web Crypto API SHA-256 Document Hash
                  </span>
                  <div className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-[11px] break-all text-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    {selectedOffer.fileSha256}
                  </div>
                </div>
              </div>

              {/* Inline Document Preview (PDF or Image) */}
              {selectedPreviewUrl && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Document Preview ({selectedOffer.fileName})
                    </span>
                    <span className="font-mono text-slate-600 dark:text-slate-400">
                      {selectedOffer.mimeType}
                    </span>
                  </div>
                  <DocumentPreviewFrame
                    url={selectedPreviewUrl}
                    fileName={selectedOffer.fileName}
                    mimeType={selectedOffer.mimeType}
                  />
                </div>
              )}

              {/* Simulated Summary */}
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <div className="font-semibold mb-1">
                  DEMO MODE · Simulated Verification Disclosure
                </div>
                <p className="leading-relaxed">{selectedOffer.extractedTextSummary}</p>
              </div>

              {/* Consistency Checks */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Simulated Consistency & Duplicate Checks
                </h3>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {selectedOffer.consistencyFlags.map((flag) => (
                    <div key={flag.code} className="flex items-start gap-3 p-3 text-xs">
                      {flag.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                      ) : flag.severity === 'critical' ? (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {flag.label}
                        </div>
                        <div className="mt-0.5 text-slate-600 dark:text-slate-400">
                          {flag.detail}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* History */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Verification History (Demo)
                </h3>
                <div className="space-y-2">
                  {selectedOffer.verificationHistory.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-col gap-1 rounded-lg border border-slate-100 bg-slate-50/50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {ev.reviewerName}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusIndicator status={ev.newStatus} />
                          <span className="font-mono tabular-nums text-slate-400">
                            {new Date(ev.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400">{ev.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Offer Letter (Demo Mode)</DialogTitle>
            <DialogDescription>
              Accepted: PDF, JPG, PNG up to 5 MB. Files are validated by binary magic bytes and
              hashed in your browser via Web Crypto SHA-256.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleUploadSubmit} className="space-y-4">
            <AlertBanner tone="error" message={uploadModalError} />
            <div className="space-y-1.5">
              <Label htmlFor="offer-file">Offer Letter File (PDF / JPG / PNG)</Label>
              <Input
                id="offer-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                aria-invalid={Boolean(uploadFieldErrors.file)}
                aria-describedby={uploadFieldErrors.file ? 'offer-file-err' : undefined}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <FieldError id="offer-file-err" message={uploadFieldErrors.file} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="emp-name">Employer Name</Label>
                <Input
                  id="emp-name"
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  aria-invalid={Boolean(uploadFieldErrors.employerName)}
                  aria-describedby={uploadFieldErrors.employerName ? 'emp-name-err' : undefined}
                  placeholder="Meridian Cloud Systems"
                />
                <FieldError id="emp-name-err" message={uploadFieldErrors.employerName} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="offer-ref">Offer ID / Reference Code</Label>
                <Input
                  id="offer-ref"
                  value={offerReferenceCode}
                  onChange={(e) => setOfferReferenceCode(e.target.value)}
                  aria-invalid={Boolean(uploadFieldErrors.offerReferenceCode)}
                  aria-describedby={uploadFieldErrors.offerReferenceCode ? 'offer-ref-err' : undefined}
                  placeholder="OFR-MCS-2026-901"
                />
                <FieldError id="offer-ref-err" message={uploadFieldErrors.offerReferenceCode} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-title">Role Title</Label>
                <Input
                  id="role-title"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  aria-invalid={Boolean(uploadFieldErrors.roleTitle)}
                  aria-describedby={uploadFieldErrors.roleTitle ? 'role-title-err' : undefined}
                  placeholder="Senior Security Engineer"
                />
                <FieldError id="role-title-err" message={uploadFieldErrors.roleTitle} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rec-email">Recruiter Email</Label>
                <Input
                  id="rec-email"
                  type="email"
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  aria-invalid={Boolean(uploadFieldErrors.recruiterEmail)}
                  aria-describedby={uploadFieldErrors.recruiterEmail ? 'rec-email-err' : undefined}
                  placeholder="hr.demo@meridiancloud.test"
                />
                <FieldError id="rec-email-err" message={uploadFieldErrors.recruiterEmail} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="issue-dt">Issue Date</Label>
                <Input
                  id="issue-dt"
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  aria-invalid={Boolean(uploadFieldErrors.issueDate)}
                  aria-describedby={uploadFieldErrors.issueDate ? 'issue-dt-err' : undefined}
                />
                <FieldError id="issue-dt-err" message={uploadFieldErrors.issueDate} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="start-dt">Start Date</Label>
                <Input
                  id="start-dt"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-invalid={Boolean(uploadFieldErrors.startDate)}
                  aria-describedby={uploadFieldErrors.startDate ? 'start-dt-err' : undefined}
                />
                <FieldError id="start-dt-err" message={uploadFieldErrors.startDate} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="curr">Currency</Label>
                <Input
                  id="curr"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  maxLength={5}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="base-sal">Base Salary</Label>
                <Input
                  id="base-sal"
                  type="number"
                  min={0}
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="var-bon">Annual Bonus</Label>
                <Input
                  id="var-bon"
                  type="number"
                  min={0}
                  value={variableBonus}
                  onChange={(e) => setVariableBonus(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eq-val">Annual Equity</Label>
                <Input
                  id="eq-val"
                  type="number"
                  min={0}
                  value={equityValue}
                  onChange={(e) => setEquityValue(e.target.value)}
                />
              </div>
            </div>
            <FieldError id="offer-comp-err" message={uploadFieldErrors.compensation} />

            <div className="space-y-1.5">
              <Label htmlFor="ben-sum">Benefits Summary (Private by default)</Label>
              <Input
                id="ben-sum"
                value={benefitsSummary}
                onChange={(e) => setBenefitsSummary(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan" disabled={submitting}>
                {submitting ? 'Hashing via Web Crypto...' : 'Submit Offer'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Demo Review Decision Dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Demo Verification Decision</DialogTitle>
            <DialogDescription>
              Simulated review decision for demonstration only — never constitutes genuine legal
              verification.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Verification status">
              {(['verified', 'flagged', 'rejected'] as OfferStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={reviewStatus === st}
                  onClick={() => setReviewStatus(st)}
                  className={`rounded-lg border py-2.5 text-xs font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-700 cursor-pointer ${
                    reviewStatus === st
                      ? 'border-cyan-700 bg-cyan-50 text-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-200'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {st === 'verified' ? 'Demo Verified' : st}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-reason">Simulated Review Rationale</Label>
              <Textarea
                id="rev-reason"
                value={reviewReason}
                onChange={(e) => setReviewReason(e.target.value)}
                aria-invalid={Boolean(reviewFieldError)}
                aria-describedby={reviewFieldError ? 'rev-reason-err' : undefined}
                placeholder="e.g., Confirmed sample offer reference in demo HRIS."
              />
              <FieldError id="rev-reason-err" message={reviewFieldError ?? undefined} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReviewOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan">
                Save Demo Decision
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Full Preview Modal */}
      <Dialog open={previewOffer !== null} onOpenChange={(o) => !o && setPreviewOffer(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Document Preview: {previewOffer?.fileName}</DialogTitle>
            <DialogDescription>
              Web Crypto SHA-256: {previewOffer?.fileSha256}
            </DialogDescription>
          </DialogHeader>
          {previewOffer && (
            <DocumentPreviewFrame
              url={getPreviewUrl(previewOffer.id, previewOffer.filePreviewUrl)}
              fileName={previewOffer.fileName}
              mimeType={previewOffer.mimeType}
              heightClass="h-[70vh]"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
