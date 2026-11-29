import { useState } from 'react';
import { ThemeProvider } from '@/src/context/ThemeContext';
import { AuthProvider, useAuth } from '@/src/context/AuthContext';
import { AuthPortal } from '@/src/components/AuthPortal';
import { AppShell, type NavTab } from '@/src/components/AppShell';
import { DashboardView } from '@/src/views/DashboardView';
import { OffersView } from '@/src/views/OffersView';
import { CompensationView } from '@/src/views/CompensationView';
import { FraudReportsView } from '@/src/views/FraudReportsView';
import { BlacklistView } from '@/src/views/BlacklistView';
import { GovernanceView } from '@/src/views/GovernanceView';
import { AuditLogsView } from '@/src/views/AuditLogsView';
import { ProfileView } from '@/src/views/ProfileView';
import { HelpLegalView } from '@/src/views/HelpLegalView';

function TrustHireWorkspace() {
  const { user, ready } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 dark:bg-slate-950 dark:text-slate-300 text-sm">
        Initializing TrustHire Demo Mode...
      </div>
    );
  }

  if (!user) {
    return <AuthPortal />;
  }

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'offers' && <OffersView />}
      {activeTab === 'compensation' && <CompensationView />}
      {activeTab === 'reports' && <FraudReportsView />}
      {activeTab === 'blacklist' && <BlacklistView />}
      {activeTab === 'governance' && <GovernanceView />}
      {activeTab === 'audit' && <AuditLogsView />}
      {activeTab === 'profile' && <ProfileView />}
      {activeTab === 'help' && <HelpLegalView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TrustHireWorkspace />
      </AuthProvider>
    </ThemeProvider>
  );
}
