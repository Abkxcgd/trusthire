import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileUp,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/controls';
import { StatusIndicator } from '@/src/components/StatusIndicator';

export function GovernanceView() {
  const {
    user,
    getGovernanceData,
    submitHrAffiliation,
    uploadCompanyDoc,
    reviewCompanyAdmin,
    reviewHrAccount,
  } = useAuth();

  const { companies, companyDocs, hrAccounts } = getGovernanceData();

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [hrCompanyId, setHrCompanyId] = useState(companies[0]?.id || '');
  const [hrJobTitle, setHrJobTitle] = useState('');
  const [hrLinkedin, setHrLinkedin] = useState('');

  const [docType, setDocType] = useState('Simulated Corporate Registration');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const activeCompanyId = hrCompanyId || companies[0]?.id || '';

  const handleHrAffiliationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      submitHrAffiliation({
        companyId: activeCompanyId,
        jobTitle: hrJobTitle || user.jobTitle || 'Talent Partner',
        linkedinUrl: hrLinkedin || user.linkedinUrl || '',
      });
      setSuccessMsg('DEMO MODE: HR affiliation submitted for simulated review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit affiliation.');
    }
  };

  const handleCompanyDocUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      setError('Select a PDF, JPG, or PNG document.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await uploadCompanyDoc(docFile, docType);
      setDocFile(null);
      setSuccessMsg('DEMO MODE: Document hashed and queued for simulated admin review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Company &amp; HR Authorization (Demo Mode)
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Simulated organization verification and HR representative authorization. No entity listed
          here is genuinely verified.
        </p>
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

      {user.role === 'hr' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>My Demo HR Affiliation</CardTitle>
                <CardDescription>
                  Request affiliation with a demo company to test HR permissions.
                </CardDescription>
              </div>
              <StatusIndicator status={user.hrVerificationStatus} />
            </div>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleHrAffiliationSubmit}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3"
            >
              <div className="space-y-1.5">
                <Label>Demo Company</Label>
                <Select value={activeCompanyId} onValueChange={setHrCompanyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select company" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.officialDomain})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hr-title">Job Title</Label>
                <Input
                  id="hr-title"
                  value={hrJobTitle}
                  onChange={(e) => setHrJobTitle(e.target.value)}
                  placeholder={user.jobTitle || 'Principal Recruiter'}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hr-li">Profile URL</Label>
                <Input
                  id="hr-li"
                  value={hrLinkedin}
                  onChange={(e) => setHrLinkedin(e.target.value)}
                  placeholder="https://example.test/in/profile"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" variant="cyan">
                  <UserCheck className="h-4 w-4" />
                  Submit Demo Affiliation
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {user.role === 'company' && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Simulated Company Document</CardTitle>
            <CardDescription>
              Upload a sample PDF, JPG, or PNG filing (hashed locally via Web Crypto SHA-256).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCompanyDocUpload}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="doc-type">Document Type</Label>
                <Input
                  id="doc-type"
                  required
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="comp-doc-file">Document File</Label>
                <Input
                  id="comp-doc-file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" variant="cyan" disabled={submitting}>
                  <FileUp className="h-4 w-4" />
                  {submitting ? 'Hashing...' : 'Upload Sample Document'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Demo Company Registry (Fictional Sample Data)</CardTitle>
          <CardDescription>
            Simulated organizations and domains used for Demo Mode testing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {companies.map((c) => {
              const docCount = companyDocs.filter((d) => d.companyId === c.id).length;
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Building2 className="h-4 w-4 text-cyan-600" />
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {c.name}
                      </span>
                      <StatusIndicator status={c.verificationStatus} />
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Demo Domain: <span className="font-mono">{c.officialDomain}</span> ·{' '}
                      {c.industry} · Reg: <span className="font-mono">{c.registrationNumber}</span>
                      {docCount > 0 ? ` · ${docCount} sample doc(s)` : ''}
                    </div>
                  </div>

                  {user.role === 'admin' && c.verificationStatus === 'pending' && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="cyan"
                        onClick={() => {
                          reviewCompanyAdmin(
                            c.id,
                            'verified',
                            'DEMO MODE: Simulated approval of sample company.'
                          );
                          setSuccessMsg(`DEMO MODE: Marked ${c.name} as Demo Verified.`);
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Demo Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          reviewCompanyAdmin(
                            c.id,
                            'rejected',
                            'DEMO MODE: Simulated rejection of sample company.'
                          );
                          setSuccessMsg(`DEMO MODE: Marked ${c.name} as Rejected.`);
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {(user.role === 'company' || user.role === 'admin') && (
        <Card>
          <CardHeader>
            <CardTitle>Demo HR Representatives</CardTitle>
            <CardDescription>
              Authorize or revoke simulated HR permissions in localStorage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hrAccounts.length === 0 ? (
              <p className="text-sm text-slate-500">No HR accounts in scope.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {hrAccounts.map((hr) => (
                  <div
                    key={hr.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {hr.fullName}
                        </span>
                        <StatusIndicator status={hr.hrVerificationStatus} />
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {hr.email} · {hr.companyName || 'Unassigned'} · {hr.jobTitle || 'HR Rep'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {hr.hrVerificationStatus !== 'verified' && (
                        <Button
                          size="sm"
                          variant="cyan"
                          onClick={() => {
                            reviewHrAccount(hr.id, 'verified');
                            setSuccessMsg(`DEMO MODE: Authorized ${hr.fullName}.`);
                          }}
                        >
                          Authorize HR
                        </Button>
                      )}
                      {hr.hrVerificationStatus === 'verified' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            reviewHrAccount(hr.id, 'revoked');
                            setSuccessMsg(`DEMO MODE: Revoked ${hr.fullName}.`);
                          }}
                        >
                          Revoke
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
