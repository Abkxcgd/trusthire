import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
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

  if (!user) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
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
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Edit your local demo persona or reset browser storage back to the initial sample data.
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

      {savedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCircle2 className="h-5 w-5 text-cyan-600" />
              Demo Account Profile
            </CardTitle>
            <CardDescription>
              Changes persist in localStorage and create an entry in Audit History.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">Full Name</Label>
                  <Input
                    id="prof-name"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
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
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-li">Profile URL</Label>
                  <Input
                    id="prof-li"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://example.test/in/profile"
                  />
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
              <ShieldCheck className="h-5 w-5 text-cyan-600" />
              Demo Mode Architecture
            </CardTitle>
            <CardDescription>
              100% browser-local execution with zero external credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-500">Active Role</span>
              <span className="font-semibold capitalize">{user.role}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-500">Demo HR Status</span>
              <StatusIndicator status={user.hrVerificationStatus} />
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
              <span className="text-slate-500">Storage Engine</span>
              <span className="font-mono font-medium">Browser localStorage</span>
            </div>
            <div className="space-y-2 pt-1 text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>SHA-256 computed via Web Crypto API (crypto.subtle.digest)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>PDF &amp; image previews rendered locally without servers</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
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
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data to Initial Sample Set
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
