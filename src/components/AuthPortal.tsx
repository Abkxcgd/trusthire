import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSearch,
  LockKeyhole,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input, Label } from '@/src/components/ui/input';
import { AlertBanner, FieldError } from '@/src/components/AlertBanner';
import { validateCustomAuthFields, type FieldErrors } from '@/src/lib/validation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/src/components/ui/controls';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import type { UserRole } from '@/src/types/trusthire';

export function AuthPortal() {
  const { loginDemo, loginWithEmail, registerDemoAccount, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tab, setTab] = useState<'roles' | 'custom'>('roles');
  const [customMode, setCustomMode] = useState<'signin' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'candidate' | 'hr' | 'company'>('candidate');
  const [companyName, setCompanyName] = useState('');
  const [officialDomain, setOfficialDomain] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [legalDialog, setLegalDialog] = useState<'faq' | 'privacy' | 'terms' | null>(null);

  const demoRoles: Array<{
    role: UserRole;
    title: string;
    persona: string;
    summary: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      role: 'candidate',
      title: 'Candidate',
      persona: 'Elena Vance',
      summary: 'Upload offers, inspect SHA-256 hashes, control salary consent, and report fraud.',
      icon: Users,
    },
    {
      role: 'hr',
      title: 'HR Professional',
      persona: 'Marcus Chen',
      summary: 'View consented compensation only, manage company affiliation, and flag suspicious offers.',
      icon: UserCheck,
    },
    {
      role: 'company',
      title: 'Company',
      persona: 'Meridian Talent Compliance',
      summary: 'Simulate employer offer confirmation, authorize HR reps, and respond to brand reports.',
      icon: Building2,
    },
    {
      role: 'admin',
      title: 'Admin',
      persona: 'Sarah Lindqvist',
      summary: 'Investigate fraud reports, govern demo blacklist & appeals, and audit all logs.',
      icon: ShieldCheck,
    },
  ];

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextFieldErrors = validateCustomAuthFields({
      mode: customMode,
      email,
      password,
      fullName,
      role,
      companyName,
      officialDomain,
    });
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    try {
      if (customMode === 'signin') {
        loginWithEmail(email, password);
      } else {
        registerDemoAccount({
          email,
          password,
          fullName,
          role,
          companyName: companyName || undefined,
          officialDomain: officialDomain || undefined,
          jobTitle: jobTitle || undefined,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate in Demo Mode.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0B1F3A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
      >
        Skip to main content
      </a>

      {/* Top Bar Contract: 3 zones */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-400">
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#0B1F3A] dark:text-white">
              TrustHire
            </span>
          </div>

          <nav
            aria-label="Help and policy navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => setLegalDialog('faq')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Help Center
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Terms of Use
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Clearly Labelled Demo Mode Disclosure */}
      <div
        role="region"
        aria-label="Demo mode notice"
        className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span>
            <strong>DEMO MODE (Frontend Only · Browser Storage):</strong> Runs completely in your
            browser using React, TypeScript, Web Crypto SHA-256, and{' '}
            <code className="font-mono">localStorage</code>. Data stays local to this browser only
            and all organizations and verifications are simulated sample records.
          </span>
        </div>
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-start gap-10 px-6 py-10 lg:grid-cols-12 lg:py-12 focus:outline-none"
      >
        {/* Left Context & Trust Architecture */}
        <section className="lg:col-span-6 space-y-7" aria-labelledby="hero-heading">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wide text-cyan-700 dark:text-cyan-400">
              TrustHire · Recruitment Offer Verification & Trust Platform (Demo)
            </p>
            <h1
              id="hero-heading"
              className="font-display text-3xl font-bold tracking-tight text-[#0B1F3A] dark:text-white sm:text-4xl"
            >
              Verify employment offers, control compensation privacy, and combat hiring fraud.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-300">
              Explore candidate, HR, employer, and administrator workflows in a self-contained browser
              sandbox powered by Web Crypto SHA-256 hashing and local persistence.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <FileSearch className="h-5 w-5 text-cyan-700 dark:text-cyan-400 mb-2.5" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Web Crypto SHA-256 Hashing
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Upload PDF, JPG, or PNG files with live browser preview and real SHA-256 duplicate
                file detection.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <LockKeyhole className="h-5 w-5 text-cyan-700 dark:text-cyan-400 mb-2.5" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Consent-Gated Salary Sharing
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Candidate compensation stays private by default. Grant and revoke HR access with
                full viewing history.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <ShieldAlert className="h-5 w-5 text-cyan-700 dark:text-cyan-400 mb-2.5" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Evidence-Based Blacklist
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Demo blacklist requires supporting evidence and admin review, with an appeal &
                overturn workflow.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <Building2 className="h-5 w-5 text-cyan-700 dark:text-cyan-400 mb-2.5" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Simulated Governance
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Clearly labelled demo verifications never claim real-world employer certification.
              </p>
            </div>
          </div>
        </section>

        {/* Right Demo Role Selector & Custom Demo Account */}
        <section className="lg:col-span-6 lg:pl-4" aria-label="Demo sign in">
          <Card className="mx-auto max-w-xl">
            <CardHeader>
              <CardTitle>Demo Login & Role Selection</CardTitle>
              <CardDescription>
                Choose a persona to enter immediately or register a custom local demo account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={tab} onValueChange={(v) => setTab(v as 'roles' | 'custom')}>
                <TabsList className="grid w-full grid-cols-2 mb-5">
                  <TabsTrigger value="roles">Quick Role Login</TabsTrigger>
                  <TabsTrigger value="custom">Custom Demo Account</TabsTrigger>
                </TabsList>

                <AlertBanner tone="error" message={error} className="mb-4" />

                <TabsContent value="roles" className="space-y-3">
                  {demoRoles.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        disabled={loading}
                        aria-label={`Enter Demo Mode as ${item.title} (${item.persona})`}
                        onClick={() => loginDemo(item.role)}
                        className="group flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-cyan-600 hover:bg-cyan-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-700 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-cyan-500/60 dark:hover:bg-cyan-950/25 cursor-pointer"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-cyan-400 dark:bg-cyan-500/15">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm text-slate-900 dark:text-white">
                                {item.title}
                              </span>
                              <span className="text-xs text-slate-600 dark:text-slate-400">
                                · {item.persona}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                              {item.summary}
                            </p>
                          </div>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-cyan-700 dark:text-slate-400 dark:group-hover:text-cyan-400 transition-colors"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </TabsContent>

                <TabsContent value="custom" className="space-y-4">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800" role="group" aria-label="Account mode">
                    <button
                      type="button"
                      aria-pressed={customMode === 'register'}
                      onClick={() => {
                        setCustomMode('register');
                        setFieldErrors({});
                        setError(null);
                      }}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        customMode === 'register'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Create Demo Profile
                    </button>
                    <button
                      type="button"
                      aria-pressed={customMode === 'signin'}
                      onClick={() => {
                        setCustomMode('signin');
                        setFieldErrors({});
                        setError(null);
                      }}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        customMode === 'signin'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Sign In with Email
                    </button>
                  </div>

                  <form noValidate onSubmit={handleCustomSubmit} className="space-y-4">
                    {customMode === 'register' && (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="reg-name">Full Name</Label>
                          <Input
                            id="reg-name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            aria-invalid={Boolean(fieldErrors.fullName)}
                            aria-describedby={fieldErrors.fullName ? 'reg-name-err' : undefined}
                            placeholder="Alex Rivera"
                          />
                          <FieldError id="reg-name-err" message={fieldErrors.fullName} />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="reg-role">Demo Role</Label>
                          <Select
                            value={role}
                            onValueChange={(v) =>
                              setRole(v as 'candidate' | 'hr' | 'company')
                            }
                          >
                            <SelectTrigger id="reg-role" aria-label="Demo Role">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="candidate">Candidate</SelectItem>
                              <SelectItem value="hr">HR Professional</SelectItem>
                              <SelectItem value="company">Company</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="demo-email">Email Address</Label>
                      <Input
                        id="demo-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'demo-email-err' : undefined}
                        placeholder={
                          customMode === 'signin'
                            ? 'candidate.demo@trusthire-demo.test'
                            : 'alex@demo-org.test'
                        }
                      />
                      <FieldError id="demo-email-err" message={fieldErrors.email} />
                    </div>

                    {customMode === 'register' && (role === 'hr' || role === 'company') && (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="reg-company">Company Name</Label>
                          <Input
                            id="reg-company"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            aria-invalid={Boolean(fieldErrors.companyName)}
                            aria-describedby={fieldErrors.companyName ? 'reg-company-err' : undefined}
                            placeholder="Meridian Cloud Systems"
                          />
                          <FieldError id="reg-company-err" message={fieldErrors.companyName} />
                        </div>
                        {role === 'company' ? (
                          <div className="space-y-1.5">
                            <Label htmlFor="reg-domain">Demo Domain</Label>
                            <Input
                              id="reg-domain"
                              value={officialDomain}
                              onChange={(e) => setOfficialDomain(e.target.value)}
                              aria-invalid={Boolean(fieldErrors.officialDomain)}
                              aria-describedby={fieldErrors.officialDomain ? 'reg-domain-err' : undefined}
                              placeholder="example.test"
                            />
                            <FieldError id="reg-domain-err" message={fieldErrors.officialDomain} />
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <Label htmlFor="reg-title">Job Title</Label>
                            <Input
                              id="reg-title"
                              value={jobTitle}
                              onChange={(e) => setJobTitle(e.target.value)}
                              placeholder="Talent Partner"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="demo-pw">Demo Passphrase (min 4 chars)</Label>
                      <Input
                        id="demo-pw"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? 'demo-pw-err' : undefined}
                        placeholder={customMode === 'signin' ? 'demo' : 'Choose a demo passphrase'}
                      />
                      <FieldError id="demo-pw-err" message={fieldErrors.password} />
                      {customMode === 'signin' && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Seeded demo account passphrase: <code className="font-mono">demo</code>
                        </p>
                      )}
                    </div>

                    <Button type="submit" variant="cyan" className="w-full" disabled={loading}>
                      {customMode === 'signin'
                        ? 'Sign In to Demo'
                        : 'Create Local Demo Profile'}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>
      </main>

      <Dialog open={legalDialog !== null} onOpenChange={(o) => !o && setLegalDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {legalDialog === 'faq'
                ? 'TrustHire Demo FAQ & Help'
                : legalDialog === 'privacy'
                ? 'Browser-Local Privacy Notice'
                : 'Demo Terms of Use'}
            </DialogTitle>
            <DialogDescription>
              Frontend-only demonstration stored locally in your browser.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {legalDialog === 'faq' && (
              <>
                <p>
                  <strong>Are any companies or offers genuinely verified here?</strong> No. This
                  is a 100% frontend Demo Mode prototype. All organizations, offers, HR profiles, and
                  blacklist entries are simulated sample records stored in{' '}
                  <code className="font-mono">localStorage</code>.
                </p>
                <p>
                  <strong>How does duplicate detection work?</strong> Every uploaded file is hashed
                  directly in your browser using the Web Crypto API (<code className="font-mono">crypto.subtle.digest</code>)
                  with SHA-256 to detect exact duplicates.
                </p>
              </>
            )}
            {legalDialog === 'privacy' && (
              <p>
                No files, credentials, or compensation figures leave your browser. All uploads,
                consents, and audit logs remain strictly inside your browser&apos;s{' '}
                <code className="font-mono">localStorage</code> and memory.
              </p>
            )}
            {legalDialog === 'terms' && (
              <p>
                Do not upload sensitive real-world PII or confidential contracts into the browser
                demo environment. Use sample or redacted files when testing workflows.
              </p>
            )}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>Zero external servers, zero API keys, 100% local browser execution.</span>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
