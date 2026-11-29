import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/controls';

export function HelpLegalView() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Help Center, Privacy &amp; Demo Terms
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          How TrustHire Demo Mode works locally in your browser.
        </p>
      </div>

      <Tabs defaultValue="faq">
        <TabsList>
          <TabsTrigger value="faq">FAQ &amp; Help Center</TabsTrigger>
          <TabsTrigger value="privacy">Privacy Notice</TabsTrigger>
          <TabsTrigger value="terms">Demo Terms</TabsTrigger>
        </TabsList>

        <TabsContent value="faq" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Are companies or offers genuinely verified in this app?</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
              <p>
                <strong>No.</strong> This application runs strictly in <strong>DEMO MODE</strong>{' '}
                using simulated data stored in <code className="font-mono">localStorage</code>.
                Statuses labelled <em>Demo Verified</em> or <em>Confirmed (Demo)</em> illustrate the
                platform workflow only and never represent real-world verification.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How does duplicate offer detection work without a server?</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              When you upload a PDF, JPG, or PNG file, TrustHire validates the binary signature
              (magic bytes) and computes a real cryptographic SHA-256 hash using the browser&apos;s{' '}
              <code className="font-mono">window.crypto.subtle.digest</code> Web Crypto API. If
              another record in <code className="font-mono">localStorage</code> shares the same
              digest, it is flagged immediately as an exact duplicate.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How do I reset everything back to the original demo records?</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Use the <strong>Reset</strong> button at the bottom of the sidebar or visit{' '}
              <strong>Profile &amp; Demo Data</strong> to restore the initial sample records.
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Browser-Local Privacy Notice &amp; Storage Limitations</CardTitle>
              <CardDescription>Zero external network calls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <p>
                <strong>1. Local Storage Limitations:</strong> Uploaded files, compensation details,
                sharing consents, and audit logs remain strictly inside your browser&apos;s{' '}
                <code className="font-mono">localStorage</code> and active memory. Because{' '}
                <code className="font-mono">localStorage</code> is unencrypted browser storage scoped
                to a single device, anyone with access to the same browser profile can inspect or
                clear stored demo records.
              </p>
              <p>
                <strong>2. Consent Simulation:</strong> Compensation breakdowns are isolated by
                role in the UI and only visible to verified HR personas when an active sharing
                consent exists (never exposed to Company or Admin views).
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="terms" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Demo Terms of Use</CardTitle>
              <CardDescription>Evaluation &amp; Demonstration Prototype</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong>1. Demonstration Purpose:</strong> Do not upload confidential personal
                records or real employment contracts. Use sample or redacted files for testing.
              </p>
              <p>
                <strong>2. No Real Certification:</strong> Nothing in this browser demo certifies,
                endorses, or blacklists any real-world company or individual.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
