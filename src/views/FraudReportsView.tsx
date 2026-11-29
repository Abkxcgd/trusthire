import React, { useState } from 'react';
import {
  Eye,
  FileText,
  Gavel,
  MessageSquare,
  Plus,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { getPreviewUrl } from '@/src/lib/demoEngine';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label, Textarea } from '@/src/components/ui/input';
import { Switch } from '@/src/components/ui/controls';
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
import { DocumentPreviewFrame } from '@/src/components/DocumentPreviewFrame';
import { validateFraudReportFields, type FieldErrors } from '@/src/lib/validation';
import type { FraudEvidence, FraudReport } from '@/src/types/trusthire';

export function FraudReportsView() {
  const {
    user,
    getVisibleReports,
    getVisibleOffers,
    submitFraudReport,
    submitCompanyReportResponse,
    appealFraudReport,
    reviewFraudReportAdmin,
  } = useAuth();

  const reports = getVisibleReports();
  const offers = getVisibleOffers();

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState<FraudReport['category']>('Fake Offer Letter');
  const [targetEntityName, setTargetEntityName] = useState('');
  const [targetEmailOrDomain, setTargetEmailOrDomain] = useState('');
  const [relatedOfferId, setRelatedOfferId] = useState('none');
  const [description, setDescription] = useState('');
  const [evidenceDesc, setEvidenceDesc] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [reportFieldErrors, setReportFieldErrors] = useState<FieldErrors>({});
  const [reportModalError, setReportModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reviewReport, setReviewReport] = useState<FraudReport | null>(null);
  const [reviewStatus, setReviewStatus] = useState<
    'under_review' | 'resolved_confirmed' | 'resolved_dismissed'
  >('resolved_confirmed');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [publishToBlacklist, setPublishToBlacklist] = useState(false);
  const [entityType, setEntityType] = useState<'Company' | 'Recruiter' | 'Domain'>('Company');

  const [actionReport, setActionReport] = useState<{
    report: FraudReport;
    mode: 'company_response' | 'appeal';
  } | null>(null);
  const [actionText, setActionText] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const [previewEvidence, setPreviewEvidence] = useState<FraudEvidence | null>(null);

  if (!user) return null;

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportModalError(null);
    setError(null);

    const nextErrors = validateFraudReportFields({
      targetEntityName,
      targetEmailOrDomain,
      description,
    });
    setReportFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitFraudReport({
        category,
        targetEntityName,
        targetEmailOrDomain,
        relatedOfferId,
        description,
        evidenceDescription: evidenceDesc,
        evidenceFile,
      });
      setCreateOpen(false);
      setTargetEntityName('');
      setTargetEmailOrDomain('');
      setDescription('');
      setEvidenceDesc('');
      setEvidenceFile(null);
      setReportFieldErrors({});
      setSuccessMsg(`DEMO MODE: Report ${created.reportCode} saved locally for review.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit report.';
      setReportModalError(msg);
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewReport) return;
    setError(null);
    if (resolutionNotes.trim().length < 8) {
      setReviewError('Investigation notes must be at least 8 characters.');
      return;
    }
    setReviewError(null);
    try {
      reviewFraudReportAdmin({
        reportId: reviewReport.id,
        status: reviewStatus,
        resolutionNotes,
        publishToBlacklist,
        entityType,
      });
      setReviewReport(null);
      setResolutionNotes('');
      setPublishToBlacklist(false);
      setSuccessMsg(`DEMO MODE: Admin review saved for ${reviewReport.reportCode}.`);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Admin review failed.');
    }
  };

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionReport) return;
    setError(null);
    if (actionText.trim().length < 10) {
      setActionError('Statement must be at least 10 characters.');
      return;
    }
    setActionError(null);
    try {
      if (actionReport.mode === 'company_response') {
        submitCompanyReportResponse(actionReport.report.id, actionText);
        setSuccessMsg('Company response recorded in Demo Mode.');
      } else {
        appealFraudReport(actionReport.report.id, actionText);
        setSuccessMsg('Appeal submitted for demo admin review.');
      }
      setActionReport(null);
      setActionText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Fraud Reporting & Investigation (Demo Mode)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Submit simulated fraud reports with Web Crypto SHA-256 evidence attachments and test
            admin investigation workflows.
          </p>
        </div>
        <Button
          variant="cyan"
          onClick={() => {
            setReportFieldErrors({});
            setReportModalError(null);
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Submit Fraud Report
        </Button>
      </div>

      <AlertBanner tone="error" message={error} />
      <AlertBanner tone="success" message={successMsg} />

      {reports.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm text-slate-500">
              No demo fraud reports found in your role scope.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <Card key={rep.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                        {rep.reportCode}
                      </span>
                      <CardTitle>{rep.targetEntityName}</CardTitle>
                      <StatusIndicator status={rep.status} />
                    </div>
                    <CardDescription className="mt-1">
                      {rep.category} · Target: {rep.targetEmailOrDomain || 'N/A'} · Reporter:{' '}
                      {rep.reporterName} · {new Date(rep.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {user.role === 'company' && rep.relatedCompanyId === user.companyId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setActionText(rep.companyResponse || '');
                          setActionReport({ report: rep, mode: 'company_response' });
                        }}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Respond / Dispute
                      </Button>
                    )}
                    {(rep.status === 'resolved_confirmed' || rep.status === 'resolved_dismissed') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setActionText('');
                          setActionReport({ report: rep, mode: 'appeal' });
                        }}
                      >
                        <Scale className="h-3.5 w-3.5" />
                        Appeal
                      </Button>
                    )}
                    {user.role === 'admin' && (
                      <Button
                        size="sm"
                        variant="cyan"
                        onClick={() => {
                          setReviewReport(rep);
                          setResolutionNotes(rep.adminResolutionNotes || '');
                        }}
                      >
                        <Gavel className="h-3.5 w-3.5" />
                        Investigate
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {rep.description}
                </p>

                {rep.evidence.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60 space-y-2">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Attached Evidence ({rep.evidence.length})
                    </div>
                    {rep.evidence.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-cyan-600" />
                          {ev.fileName} — {ev.description}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px]">
                            SHA-256: {ev.fileSha256.slice(0, 12)}...
                          </span>
                          {getPreviewUrl(ev.id, ev.filePreviewUrl) && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => setPreviewEvidence(ev)}
                            >
                              <Eye className="h-3 w-3" />
                              Preview
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {rep.companyResponse && (
                  <div className="rounded-lg border border-cyan-200 bg-cyan-50/50 p-3 text-xs dark:border-cyan-900/50 dark:bg-cyan-950/30">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Demo Company Response:{' '}
                    </span>
                    {rep.companyResponse}
                  </div>
                )}

                {rep.adminResolutionNotes && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Admin Findings (Demo):{' '}
                    </span>
                    {rep.adminResolutionNotes}
                  </div>
                )}

                {rep.appealReason && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
                    <span className="font-semibold text-amber-900 dark:text-amber-200">
                      Appeal Submitted:{' '}
                    </span>
                    {rep.appealReason}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Submit Report Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Submit Fraud Report (Demo Mode)</DialogTitle>
            <DialogDescription>
              Unverified reports are never published to the demo blacklist without evidence and admin
              review.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitReport} className="space-y-4">
            <AlertBanner tone="error" message={reportModalError} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rep-category">Fraud Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as FraudReport['category'])}
                >
                  <SelectTrigger id="rep-category" aria-label="Fraud Category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fake Offer Letter">Fake Offer Letter</SelectItem>
                    <SelectItem value="Recruiter Impersonation">Recruiter Impersonation</SelectItem>
                    <SelectItem value="Suspicious Company">Suspicious Company</SelectItem>
                    <SelectItem value="Salary Misrepresentation">
                      Salary Misrepresentation
                    </SelectItem>
                    <SelectItem value="Document Tampering">Document Tampering</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rep-linked-offer">Linked Offer (Optional)</Label>
                <Select value={relatedOfferId} onValueChange={setRelatedOfferId}>
                  <SelectTrigger id="rep-linked-offer" aria-label="Linked Offer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No linked offer</SelectItem>
                    {offers.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.offerReferenceCode} — {o.declaredEmployer}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rep-entity">Target Entity / Recruiter Name</Label>
                <Input
                  id="rep-entity"
                  value={targetEntityName}
                  onChange={(e) => setTargetEntityName(e.target.value)}
                  aria-invalid={Boolean(reportFieldErrors.targetEntityName)}
                  aria-describedby={reportFieldErrors.targetEntityName ? 'rep-entity-err' : undefined}
                  placeholder="Vanguard Global Staffing"
                />
                <FieldError id="rep-entity-err" message={reportFieldErrors.targetEntityName} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rep-email">Suspect Email or Domain</Label>
                <Input
                  id="rep-email"
                  value={targetEmailOrDomain}
                  onChange={(e) => setTargetEmailOrDomain(e.target.value)}
                  aria-invalid={Boolean(reportFieldErrors.targetEmailOrDomain)}
                  aria-describedby={reportFieldErrors.targetEmailOrDomain ? 'rep-email-err' : undefined}
                  placeholder="recruiter@lookalike-domain.test"
                />
                <FieldError id="rep-email-err" message={reportFieldErrors.targetEmailOrDomain} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rep-desc">Incident Description (min 15 chars)</Label>
              <Textarea
                id="rep-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={Boolean(reportFieldErrors.description)}
                aria-describedby={reportFieldErrors.description ? 'rep-desc-err' : undefined}
                placeholder="Describe suspicious fee requests, domain impersonation, or altered documents..."
              />
              <FieldError id="rep-desc-err" message={reportFieldErrors.description} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rep-ev-file">
                Supporting Evidence (PDF, JPG, PNG — required for Demo Blacklist escalation)
              </Label>
              <Input
                id="rep-ev-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
              />
            </div>

            {evidenceFile && (
              <div className="space-y-1.5">
                <Label htmlFor="rep-ev-desc">Evidence Description</Label>
                <Input
                  id="rep-ev-desc"
                  value={evidenceDesc}
                  onChange={(e) => setEvidenceDesc(e.target.value)}
                  placeholder="e.g., Screenshot of deposit demand"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Admin Investigation Dialog */}
      <Dialog open={reviewReport !== null} onOpenChange={(o) => !o && setReviewReport(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Admin Investigation (Demo): {reviewReport?.reportCode}</DialogTitle>
            <DialogDescription>
              Simulated investigation. Adding an entity to the Demo Blacklist requires at least 1
              attached evidence file.
            </DialogDescription>
          </DialogHeader>
          {reviewReport && (
            <form noValidate onSubmit={handleAdminReview} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="adm-res-status">Resolution Status</Label>
                <Select
                  value={reviewStatus}
                  onValueChange={(v) =>
                    setReviewStatus(
                      v as 'under_review' | 'resolved_confirmed' | 'resolved_dismissed'
                    )
                  }
                >
                  <SelectTrigger id="adm-res-status" aria-label="Resolution Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="under_review">Under Review</SelectItem>
                    <SelectItem value="resolved_confirmed">Confirmed Fraud (Demo)</SelectItem>
                    <SelectItem value="resolved_dismissed">Dismissed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="adm-notes">Investigation Notes (min 8 chars)</Label>
                <Textarea
                  id="adm-notes"
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  aria-invalid={Boolean(reviewError)}
                  aria-describedby={reviewError ? 'adm-notes-err' : undefined}
                />
                <FieldError id="adm-notes-err" message={reviewError ?? undefined} />
              </div>

              {reviewStatus === 'resolved_confirmed' && (
                <div className="space-y-3 rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="publish-bl-switch" className="text-xs font-semibold">
                        Add to Evidence-Based Demo Blacklist
                      </Label>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        Evidence attached: {reviewReport.evidence.length} file(s)
                      </div>
                    </div>
                    <Switch
                      id="publish-bl-switch"
                      aria-label="Add to Evidence-Based Demo Blacklist"
                      checked={publishToBlacklist}
                      onCheckedChange={setPublishToBlacklist}
                      disabled={reviewReport.evidence.length === 0}
                    />
                  </div>
                  {reviewReport.evidence.length === 0 && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      Cannot add to demo blacklist without supporting evidence.
                    </p>
                  )}
                  {publishToBlacklist && (
                    <div className="space-y-1.5">
                      <Label htmlFor="bl-entity-type">Entity Classification</Label>
                      <Select
                        value={entityType}
                        onValueChange={(v) =>
                          setEntityType(v as 'Company' | 'Recruiter' | 'Domain')
                        }
                      >
                        <SelectTrigger id="bl-entity-type" aria-label="Entity Classification">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Company">Company</SelectItem>
                          <SelectItem value="Recruiter">Recruiter</SelectItem>
                          <SelectItem value="Domain">Domain</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setReviewReport(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="cyan">
                  Save Investigation
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Company Response / Appeal Dialog */}
      <Dialog open={actionReport !== null} onOpenChange={(o) => !o && setActionReport(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionReport?.mode === 'company_response'
                ? 'Company Response (Demo)'
                : 'Submit Formal Appeal (Demo)'}
            </DialogTitle>
            <DialogDescription>
              {actionReport?.report.reportCode} — {actionReport?.report.targetEntityName}
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleActionSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="act-text">Statement (min 10 chars)</Label>
              <Textarea
                id="act-text"
                value={actionText}
                onChange={(e) => setActionText(e.target.value)}
                aria-invalid={Boolean(actionError)}
                aria-describedby={actionError ? 'act-text-err' : undefined}
              />
              <FieldError id="act-text-err" message={actionError ?? undefined} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setActionReport(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cyan">
                Submit
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Evidence Preview Modal */}
      <Dialog
        open={previewEvidence !== null}
        onOpenChange={(o) => !o && setPreviewEvidence(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Evidence Preview: {previewEvidence?.fileName}</DialogTitle>
            <DialogDescription>
              Web Crypto SHA-256: {previewEvidence?.fileSha256}
            </DialogDescription>
          </DialogHeader>
          {previewEvidence && (
            <DocumentPreviewFrame
              url={getPreviewUrl(previewEvidence.id, previewEvidence.filePreviewUrl)}
              fileName={previewEvidence.fileName}
              mimeType={previewEvidence.mimeType}
              heightClass="h-[70vh]"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
