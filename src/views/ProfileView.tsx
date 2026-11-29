import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { validateProfilePatch, type FieldErrors } from '@/src/lib/validation';
import { AlertBanner, FieldError } from '@/src/components/AlertBanner';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label } from '@/src/components/ui/input';
import { StatusIndicator } from '@/src/components/StatusIndicator';

export function ProfileView() {
  const { user, updateProfile, resetDemoData, loading } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  if (!user) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    const validationErrors = validateProfilePatch({
      fullName,
      jobTitle,
      linkedinUrl,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError('Please fix the highlighted profile fields.');
      return;
    }
    setFieldErrors({});

    try {
      updateProfile({ fullName, jobTitle, linkedinUrl });
      setSavedMsg('Demo profile details saved to localStorage.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  const handleReset = async () => {
    await resetDemoData();
    setSavedMsg('Demo dataset restored to initial sample records.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile &amp; Demo Data Controls
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Edit your local demo persona or reset browser storage back to the initial sample data.
        </p>
      </div>

      <AlertBanner tone="error" message={error} />
      <AlertBanner tone="success" message={savedMsg} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCircle2 className="h-5 w-5 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              Demo Account Profile
            </CardTitle>
            <CardDescription>
              Changes persist in localStorage and create an entry in Audit History.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form noValidate onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">Full Name</Label>
                  <Input
                    id="prof-name"
                    required
                    minLength={2}
                    value={fullName}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={fieldErrors.fullName ? 'prof-name-error' : undefined}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                    }}
                  />
                  <FieldError id="prof-name-error" message={fieldErrors.fullName} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-email">Demo Email</Label>
                  <Input id="prof-email" value={user.email} disabled />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-title">Job Title</Label>
                  <Input
                    id="prof-title"
                    value={jobTitle}
                    aria-invalid={Boolean(fieldErrors.jobTitle)}
                    aria-describedby={fieldErrors.jobTitle ? 'prof-title-error' : undefined}
                    onChange={(e) => {
                      setJobTitle(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, jobTitle: '' }));
                    }}
                  />
                  <FieldError id="prof-title-error" message={fieldErrors.jobTitle} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-li">Profile URL</Label>
                  <Input
                    id="prof-li"
                    type="url"
                    value={linkedinUrl}
                    aria-invalid={Boolean(fieldErrors.linkedinUrl)}
                    aria-describedby={fieldErrors.linkedinUrl ? 'prof-li-error' : undefined}
                    onChange={(e) => {
                      setLinkedinUrl(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, linkedinUrl: '' }));
                    }}
                    placeholder="https://example.test/in/profile"
                  />
                  <FieldError id="prof-li-error" message={fieldErrors.linkedinUrl} />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="cyan">
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              Demo Mode Architecture
            </CardTitle>
            <CardDescription>
              100% browser-local execution with zero external credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Active Role</span>
              <span className="font-semibold capitalize">{user.role}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Demo HR Status</span>
              <StatusIndicator status={user.hrVerificationStatus} />
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Storage Engine</span>
              <span className="font-mono font-medium">Browser localStorage (unencrypted)</span>
            </div>
            <div className="space-y-2 pt-1 text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>SHA-256 computed via Web Crypto API (crypto.subtle.digest)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>PDF &amp; image previews rendered locally without servers</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>No API keys, Supabase credentials, or backend required</span>
              </div>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={loading}
                onClick={handleReset}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset Demo Data to Initial Sample Set
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
