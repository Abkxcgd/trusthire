import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  buildSamplePdfText,
  canUserAccessCompensation,
  canUserAccessOffer,
  computeSha256Hex,
  createInitialDemoDatabase,
  DEMO_ACTIVE_USER_KEY,
  DEMO_STORAGE_KEY,
  loadStoredDemoDatabase,
  makeAuditLog,
  makeNotification,
  runDemoConsistencyChecks,
  saveDemoDatabase,
  setPreviewCache,
  textToPdfDataUrl,
  uid,
  validateClientFile,
} from '@/src/lib/demoEngine';
import {
  isSafeHttpUrl,
  isValidEmail,
  validateBlacklistAppealReason,
  validateFraudReportFields,
  validateOfferUploadFields,
  validateProfilePatch,
} from '@/src/lib/validation';
import type {
  AppNotification,
  AuditLog,
  BlacklistRecord,
  Company,
  CompanyVerificationDoc,
  CompensationRecord,
  DashboardPayload,
  DemoDatabase,
  FraudReport,
  Offer,
  OfferStatus,
  SharingConsent,
  UserProfile,
  UserRole,
} from '@/src/types/trusthire';

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: 'candidate' | 'hr' | 'company';
  companyName?: string;
  officialDomain?: string;
  jobTitle?: string;
}

interface UploadOfferPayload {
  file: File;
  employerName: string;
  offerReferenceCode: string;
  roleTitle: string;
  issueDate: string;
  startDate: string;
  recruiterEmail: string;
  baseSalary: number;
  variableBonus: number;
  equityValue: number;
  currency: string;
  benefitsSummary: string;
}

interface SubmitReportPayload {
  category: FraudReport['category'];
  targetEntityName: string;
  targetEmailOrDomain: string;
  relatedOfferId?: string;
  description: string;
  evidenceDescription?: string;
  evidenceFile?: File | null;
}

interface AuthContextValue {
  db: DemoDatabase | null;
  user: UserProfile | null;
  ready: boolean;
  loading: boolean;
  loginDemo: (role: UserRole) => void;
  loginWithEmail: (email: string, password: string) => void;
  registerDemoAccount: (payload: RegisterPayload) => void;
  logout: () => void;
  resetDemoData: () => Promise<void>;
  updateProfile: (patch: { fullName: string; jobTitle: string; linkedinUrl: string }) => void;

  // Queries scoped by active user's role
  getDashboardData: () => DashboardPayload;
  getVisibleOffers: () => Offer[];
  getVisibleCompensations: () => CompensationRecord[];
  getVisibleConsents: () => SharingConsent[];
  getVerifiedHrDirectory: () => UserProfile[];
  getVisibleReports: () => FraudReport[];
  getVisibleBlacklist: () => BlacklistRecord[];
  getVisibleAuditLogs: () => AuditLog[];
  getUserNotifications: () => AppNotification[];
  getGovernanceData: () => {
    companies: Company[];
    companyDocs: CompanyVerificationDoc[];
    hrAccounts: UserProfile[];
  };
  searchRecords: (query: string) => {
    offers: Offer[];
    companies: Company[];
    blacklist: BlacklistRecord[];
    reports: FraudReport[];
  };

  // Actions
  uploadOffer: (payload: UploadOfferPayload) => Promise<Offer>;
  uploadSampleOffer: (preset: 'clean' | 'duplicate' | 'tampered') => Promise<Offer>;
  reviewOffer: (offerId: string, status: OfferStatus, reason: string) => Offer;
  grantConsent: (params: {
    offerId: string;
    hrProfileId: string;
    purpose: string;
    expiresAt: string | null;
  }) => SharingConsent;
  revokeConsent: (consentId: string) => void;
  recordHrCompensationView: () => void;
  submitFraudReport: (payload: SubmitReportPayload) => Promise<FraudReport>;
  submitCompanyReportResponse: (reportId: string, response: string) => void;
  appealFraudReport: (reportId: string, appealReason: string) => void;
  reviewFraudReportAdmin: (params: {
    reportId: string;
    status: 'under_review' | 'resolved_confirmed' | 'resolved_dismissed';
    resolutionNotes: string;
    publishToBlacklist: boolean;
    entityType: 'Company' | 'Recruiter' | 'Domain';
  }) => void;
  appealBlacklistRecord: (recordId: string, appealReason: string) => void;
  resolveBlacklistAppeal: (
    recordId: string,
    decision: 'uphold' | 'overturn',
    notes: string
  ) => void;
  submitHrAffiliation: (params: {
    companyId: string;
    jobTitle: string;
    linkedinUrl: string;
  }) => void;
  uploadCompanyDoc: (file: File, documentType: string) => Promise<void>;
  reviewCompanyAdmin: (companyId: string, status: 'verified' | 'rejected', notes: string) => void;
  reviewHrAccount: (hrId: string, status: 'verified' | 'rejected' | 'revoked') => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeUser(acc: DemoDatabase['accounts'][number]): UserProfile {
  const { demoPassword: _pw, ...profile } = acc;
  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DemoDatabase | null>(null);
  const [activeUserId, setActiveUserId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(DEMO_ACTIVE_USER_KEY);
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const existing = loadStoredDemoDatabase();
    if (existing) {
      setDb(existing);
      setReady(true);
    } else {
      createInitialDemoDatabase().then((initial) => {
        if (!mounted) return;
        saveDemoDatabase(initial);
        setDb(initial);
        setReady(true);
      });
    }
    return () => {
      mounted = false;
    };
  }, []);

  const commitDb = useCallback((updater: (prev: DemoDatabase) => DemoDatabase) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveDemoDatabase(next);
      return next;
    });
  }, []);

  const persistActiveUser = useCallback((id: string | null) => {
    setActiveUserId(id);
    try {
      if (id) {
        window.localStorage.setItem(DEMO_ACTIVE_USER_KEY, id);
      } else {
        window.localStorage.removeItem(DEMO_ACTIVE_USER_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const userAccount = db && activeUserId
    ? db.accounts.find((a) => a.id === activeUserId) || null
    : null;
  const user: UserProfile | null = userAccount ? sanitizeUser(userAccount) : null;

  const loginDemo = useCallback(
    (role: UserRole) => {
      if (!db) return;
      const match = db.accounts.find((a) => a.isDemoAccount && a.role === role);
      if (!match) return;
      const profile = sanitizeUser(match);
      persistActiveUser(profile.id);
      commitDb((prev) => ({
        ...prev,
        auditLogs: [
          makeAuditLog(
            profile,
            'DEMO_ROLE_SELECTED',
            'auth',
            profile.id,
            `Entered clearly labelled Demo Mode as ${role}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, persistActiveUser, commitDb]
  );

  const loginWithEmail = useCallback(
    (email: string, password: string) => {
      if (!db) throw new Error('Demo store is still initializing.');
      const normalized = email.trim().toLowerCase();
      const match = db.accounts.find((a) => a.email.toLowerCase() === normalized);
      if (!match || match.demoPassword !== password) {
        throw new Error('Invalid demo email or password.');
      }
      const profile = sanitizeUser(match);
      persistActiveUser(profile.id);
    },
    [db, persistActiveUser]
  );

  const registerDemoAccount = useCallback(
    (payload: RegisterPayload) => {
      if (!db) throw new Error('Demo store is initializing.');
      const normalized = payload.email.trim().toLowerCase();
      if (!isValidEmail(normalized) || payload.fullName.trim().length < 2) {
        throw new Error('Provide a valid name and email address.');
      }
      if (payload.password.length < 4) {
        throw new Error('Demo password must be at least 4 characters.');
      }
      if (db.accounts.some((a) => a.email.toLowerCase() === normalized)) {
        throw new Error('An account with this email already exists in Demo Mode.');
      }

      const newUserId = uid('user');
      let companyId: string | null = null;
      let companyName: string | null = null;
      let newCompany: Company | null = null;

      if (payload.role === 'company') {
        companyId = uid('comp');
        companyName = (payload.companyName || `${payload.fullName}'s Demo Org`).trim();
        newCompany = {
          id: companyId,
          name: companyName,
          officialDomain: (payload.officialDomain || normalized.split('@')[1] || 'demo.test')
            .trim()
            .toLowerCase(),
          industry: 'Demo Organization',
          headquarters: 'Remote',
          registrationNumber: `DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          verificationStatus: 'pending',
          ownerProfileId: newUserId,
          createdAt: new Date().toISOString(),
        };
      } else if (payload.role === 'hr' && payload.companyName) {
        const matched = db.companies.find(
          (c) => c.name.toLowerCase() === payload.companyName!.trim().toLowerCase()
        );
        if (matched) {
          companyId = matched.id;
          companyName = matched.name;
        } else {
          companyName = payload.companyName.trim();
        }
      }

      const newAcc: DemoDatabase['accounts'][number] = {
        id: newUserId,
        email: normalized,
        fullName: `${payload.fullName.trim()} (Demo)`,
        role: payload.role,
        companyId,
        companyName,
        hrVerificationStatus: payload.role === 'hr' ? 'pending' : 'unsubmitted',
        jobTitle: payload.jobTitle?.trim(),
        createdAt: new Date().toISOString(),
        isDemoAccount: true,
        demoPassword: payload.password,
      };

      const profile = sanitizeUser(newAcc);
      commitDb((prev) => ({
        ...prev,
        companies: newCompany ? [newCompany, ...prev.companies] : prev.companies,
        accounts: [newAcc, ...prev.accounts],
        auditLogs: [
          makeAuditLog(
            profile,
            'DEMO_ACCOUNT_CREATED',
            'profile',
            profile.id,
            `Created local demo ${payload.role} profile (${normalized}).`
          ),
          ...prev.auditLogs,
        ],
      }));
      persistActiveUser(profile.id);
    },
    [db, commitDb, persistActiveUser]
  );

  const logout = useCallback(() => {
    persistActiveUser(null);
  }, [persistActiveUser]);

  const resetDemoData = useCallback(async () => {
    setLoading(true);
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      const fresh = await createInitialDemoDatabase();
      saveDemoDatabase(fresh);
      setDb(fresh);
      if (activeUserId && !fresh.accounts.some((a) => a.id === activeUserId)) {
        persistActiveUser('user-candidate-1');
      }
    } finally {
      setLoading(false);
    }
  }, [activeUserId, persistActiveUser]);

  const updateProfile = useCallback(
    (patch: { fullName: string; jobTitle: string; linkedinUrl: string }) => {
      if (!user) return;
      const errors = validateProfilePatch(patch);
      const firstError = Object.values(errors)[0];
      if (firstError) {
        throw new Error(firstError);
      }
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === user.id
            ? {
                ...a,
                fullName: patch.fullName.trim().slice(0, 80),
                jobTitle: patch.jobTitle.trim().slice(0, 80),
                linkedinUrl: patch.linkedinUrl.trim(),
              }
            : a
        ),
        auditLogs: [
          makeAuditLog(user, 'PROFILE_UPDATED', 'profile', user.id, 'Updated demo profile info.'),
          ...prev.auditLogs,
        ],
      }));
    },
    [user, commitDb]
  );

  // Scoped selectors
  const getVisibleOffers = useCallback((): Offer[] => {
    if (!db || !user) return [];
    return db.offers.filter((o) => canUserAccessOffer(user, o, db));
  }, [db, user]);

  const getVisibleCompensations = useCallback((): CompensationRecord[] => {
    if (!db || !user) return [];
    return db.compensations.filter((c) => canUserAccessCompensation(user, c, db));
  }, [db, user]);

  const recordHrCompensationView = useCallback(() => {
    if (!db || !user || user.role !== 'hr') return;
    const now = new Date().toISOString();
    let changed = false;
    const newLogs: AuditLog[] = [];

    const nextConsents = db.consents.map((c) => {
      if (
        c.hrProfileId === user.id &&
        c.status === 'active' &&
        (!c.expiresAt || Date.parse(c.expiresAt) > Date.now())
      ) {
        const last = c.accessHistory[0];
        if (!last || Date.now() - Date.parse(last.accessedAt) > 60_000) {
          changed = true;
          newLogs.push(
            makeAuditLog(
              user,
              'COMPENSATION_ACCESSED',
              'compensation_record',
              c.compensationId,
              `HR user ${user.fullName} viewed consented compensation under ${c.id}.`
            )
          );
          return {
            ...c,
            accessHistory: [
              {
                id: uid('acc'),
                hrProfileId: user.id,
                hrName: user.fullName,
                accessedAt: now,
                context: 'Viewed consented compensation details (Demo Mode)',
              },
              ...c.accessHistory,
            ],
          };
        }
      }
      return c;
    });

    if (changed) {
      commitDb((prev) => ({
        ...prev,
        consents: nextConsents,
        auditLogs: [...newLogs, ...prev.auditLogs],
      }));
    }
  }, [db, user, commitDb]);

  const getVisibleConsents = useCallback((): SharingConsent[] => {
    if (!db || !user) return [];
    if (user.role === 'candidate') return db.consents.filter((c) => c.candidateId === user.id);
    if (user.role === 'hr') return db.consents.filter((c) => c.hrProfileId === user.id);
    if (user.role === 'admin') return db.consents;
    return [];
  }, [db, user]);

  const getVerifiedHrDirectory = useCallback((): UserProfile[] => {
    if (!db) return [];
    return db.accounts
      .filter((a) => a.role === 'hr' && a.hrVerificationStatus === 'verified')
      .map(sanitizeUser);
  }, [db]);

  const getVisibleReports = useCallback((): FraudReport[] => {
    if (!db || !user) return [];
    if (user.role === 'admin') return db.fraudReports;
    if (user.role === 'company') {
      return db.fraudReports.filter(
        (r) => r.reporterId === user.id || (user.companyId && r.relatedCompanyId === user.companyId)
      );
    }
    return db.fraudReports.filter((r) => r.reporterId === user.id);
  }, [db, user]);

  const getVisibleBlacklist = useCallback((): BlacklistRecord[] => {
    if (!db || !user) return [];
    return user.role === 'admin'
      ? db.blacklist
      : db.blacklist.filter((b) => b.status !== 'overturned');
  }, [db, user]);

  const getVisibleAuditLogs = useCallback((): AuditLog[] => {
    if (!db || !user) return [];
    return user.role === 'admin'
      ? db.auditLogs
      : db.auditLogs.filter((l) => l.actorId === user.id);
  }, [db, user]);

  const getUserNotifications = useCallback((): AppNotification[] => {
    if (!db || !user) return [];
    return db.notifications.filter((n) => n.userId === user.id);
  }, [db, user]);

  const getGovernanceData = useCallback(() => {
    if (!db || !user) return { companies: [], companyDocs: [], hrAccounts: [] };
    const hrAccounts = db.accounts
      .filter((a) => a.role === 'hr')
      .filter(
        (a) =>
          user.role === 'admin' ||
          a.id === user.id ||
          (user.role === 'company' && user.companyId && a.companyId === user.companyId)
      )
      .map(sanitizeUser);

    const companyDocs =
      user.role === 'admin'
        ? db.companyDocs
        : db.companyDocs.filter((d) => user.companyId && d.companyId === user.companyId);

    return { companies: db.companies, companyDocs, hrAccounts };
  }, [db, user]);

  const getDashboardData = useCallback((): DashboardPayload => {
    const visibleOffers = getVisibleOffers();
    const visibleReports = getVisibleReports();
    const visibleConsents = getVisibleConsents();
    const activeConsents = visibleConsents.filter((c) => c.status === 'active').length;
    const visibleAudits = getVisibleAuditLogs().slice(0, 8);
    const blacklistCount = db
      ? db.blacklist.filter((b) => b.status !== 'overturned').length
      : 0;

    return {
      role: user?.role || 'candidate',
      isDemoMode: true,
      stats: {
        totalOffers: visibleOffers.length,
        verifiedOffers: visibleOffers.filter((o) => o.status === 'verified').length,
        pendingOffers: visibleOffers.filter((o) => o.status === 'pending').length,
        flaggedOffers: visibleOffers.filter((o) => o.status === 'flagged').length,
        rejectedOffers: visibleOffers.filter((o) => o.status === 'rejected').length,
        fraudReports: visibleReports.length,
        confirmedBlacklist: blacklistCount,
        activeConsents,
      },
      monthlySeries: [
        { month: 'Jul', verified: 12, pending: 4, flagged: 2 },
        { month: 'Aug', verified: 18, pending: 5, flagged: 3 },
        { month: 'Sep', verified: 24, pending: 6, flagged: 2 },
        { month: 'Oct', verified: 29, pending: 7, flagged: 4 },
        {
          month: 'Nov',
          verified: 31 + visibleOffers.filter((o) => o.status === 'verified').length,
          pending: 5 + visibleOffers.filter((o) => o.status === 'pending').length,
          flagged: 2 + visibleOffers.filter((o) => o.status === 'flagged').length,
        },
      ],
      recentActivities: visibleAudits,
    };
  }, [db, user, getVisibleOffers, getVisibleReports, getVisibleConsents, getVisibleAuditLogs]);

  const searchRecords = useCallback(
    (query: string) => {
      const q = query.trim().toLowerCase();
      if (!q || !db) return { offers: [], companies: [], blacklist: [], reports: [] };

      const offers = getVisibleOffers()
        .filter(
          (o) =>
            o.declaredEmployer.toLowerCase().includes(q) ||
            o.offerReferenceCode.toLowerCase().includes(q) ||
            o.roleTitle.toLowerCase().includes(q) ||
            o.fileSha256.toLowerCase().includes(q)
        )
        .slice(0, 6);

      const companies = db.companies
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.officialDomain.toLowerCase().includes(q) ||
            c.industry.toLowerCase().includes(q)
        )
        .slice(0, 5);

      const blacklist = getVisibleBlacklist()
        .filter(
          (b) =>
            b.entityName.toLowerCase().includes(q) ||
            b.identifier.toLowerCase().includes(q) ||
            b.findingsSummary.toLowerCase().includes(q)
        )
        .slice(0, 5);

      const reports = getVisibleReports()
        .filter(
          (r) =>
            r.reportCode.toLowerCase().includes(q) ||
            r.targetEntityName.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q)
        )
        .slice(0, 5);

      return { offers, companies, blacklist, reports };
    },
    [db, getVisibleOffers, getVisibleBlacklist, getVisibleReports]
  );

  // ---------------------------------------------------------------------------
  // ACTIONS
  // ---------------------------------------------------------------------------
  const uploadOffer = useCallback(
    async (payload: UploadOfferPayload): Promise<Offer> => {
      if (!db || !user) throw new Error('Sign in to upload an offer.');
      if (!['candidate', 'hr', 'admin'].includes(user.role)) {
        throw new Error('Your active role cannot upload candidate offers.');
      }

      const fieldErrors = validateOfferUploadFields(payload);
      const firstErr = Object.values(fieldErrors)[0];
      if (firstErr) {
        throw new Error(firstErr);
      }

      const validated = await validateClientFile(payload.file);
      const blacklistedIdentifiers = db.blacklist
        .filter((b) => b.status !== 'overturned')
        .map((b) => b.identifier);

      const analysis = runDemoConsistencyChecks({
        sha256: validated.sha256,
        employerName: payload.employerName,
        offerReferenceCode: payload.offerReferenceCode,
        recruiterEmail: payload.recruiterEmail,
        issueDate: payload.issueDate,
        startDate: payload.startDate,
        existingOffers: db.offers,
        companies: db.companies,
        blacklistedIdentifiers,
      });

      const offerId = uid('offer');
      const now = new Date().toISOString();
      setPreviewCache(offerId, validated.previewDataUrl);

      const newOffer: Offer = {
        id: offerId,
        candidateId: user.id,
        candidateName: user.fullName,
        companyId: analysis.matchedCompany ? analysis.matchedCompany.id : null,
        declaredEmployer: payload.employerName.trim(),
        offerReferenceCode: payload.offerReferenceCode.trim(),
        roleTitle: payload.roleTitle.trim(),
        issueDate: payload.issueDate,
        startDate: payload.startDate,
        recruiterEmail: payload.recruiterEmail.trim(),
        fileName: validated.safeName,
        mimeType: validated.mimeType,
        fileSizeBytes: validated.sizeBytes,
        fileSha256: validated.sha256,
        filePreviewUrl: validated.previewDataUrl,
        isDuplicate: analysis.isDuplicate,
        duplicateOfOfferId: analysis.duplicateOfOfferId,
        extractionSource: 'demo_parser',
        extractedTextSummary:
          `[DEMO MODE — Simulated Parser] Hashed "${validated.safeName}" with Web Crypto SHA-256. ` +
          `Automated intake never marks offers genuinely verified.`,
        consistencyFlags: analysis.checks,
        status: analysis.recommendedStatus,
        createdAt: now,
        updatedAt: now,
        verificationHistory: [
          {
            id: uid('ov'),
            offerId,
            reviewerId: null,
            reviewerName: 'Demo Intake Parser (Simulated)',
            reviewerRole: 'system_parser',
            previousStatus: null,
            newStatus: analysis.recommendedStatus,
            reason: analysis.isDuplicate
              ? `Web Crypto SHA-256 duplicate detected against offer ${analysis.duplicateOfOfferId}.`
              : analysis.recommendedStatus === 'flagged'
              ? 'Simulated consistency checks flagged anomalies. Requires demo Company/Admin review.'
              : 'Simulated intake completed. Pending demo Company/Admin review.',
            createdAt: now,
          },
        ],
      };

      const totalCtc =
        Number(payload.baseSalary) +
        Number(payload.variableBonus) +
        Number(payload.equityValue);

      const compRecord: CompensationRecord = {
        id: uid('comp-rec'),
        offerId,
        candidateId: user.id,
        candidateName: user.fullName,
        employerName: newOffer.declaredEmployer,
        roleTitle: newOffer.roleTitle,
        offerStatus: newOffer.status,
        currency: payload.currency || 'USD',
        baseSalary: Number(payload.baseSalary) || 0,
        variableBonus: Number(payload.variableBonus) || 0,
        equityValue: Number(payload.equityValue) || 0,
        totalCtc,
        benefitsSummary: payload.benefitsSummary.trim() || 'Standard benefits package',
        isPrivate: true,
        createdAt: now,
      };

      const extraNotifications: AppNotification[] = [];
      if (analysis.matchedCompany?.ownerProfileId) {
        extraNotifications.push(
          makeNotification(
            analysis.matchedCompany.ownerProfileId,
            'New Demo Offer Uploaded',
            `${user.fullName} uploaded sample offer ${newOffer.offerReferenceCode} naming ${newOffer.declaredEmployer}.`,
            'verification'
          )
        );
      }

      commitDb((prev) => ({
        ...prev,
        offers: [newOffer, ...prev.offers],
        compensations: [compRecord, ...prev.compensations],
        notifications: [...extraNotifications, ...prev.notifications],
        auditLogs: [
          makeAuditLog(
            user,
            'OFFER_UPLOADED',
            'offer',
            offerId,
            `Uploaded ${validated.safeName} (Web Crypto SHA-256: ${validated.sha256.slice(0, 12)}...) -> ${newOffer.status}.`
          ),
          ...prev.auditLogs,
        ],
      }));

      return newOffer;
    },
    [db, user, commitDb]
  );

  const uploadSampleOffer = useCallback(
    async (preset: 'clean' | 'duplicate' | 'tampered'): Promise<Offer> => {
      if (!db || !user) throw new Error('Sign in first.');
      if (!['candidate', 'hr', 'admin'].includes(user.role)) {
        throw new Error('Your active role cannot upload candidate offers.');
      }
      let pdfText: string;
      let fileName: string;
      let employerName: string;
      let offerReferenceCode: string;
      let roleTitle: string;
      let issueDate: string;
      let startDate: string;
      let recruiterEmail: string;
      let baseSalary = 160000;

      if (preset === 'duplicate') {
        // Use exact same PDF payload as offer-1 so Web Crypto SHA-256 detects a real binary duplicate
        pdfText = buildSamplePdfText([
          'DEMO OFFER LETTER - NOT GENUINELY VERIFIED',
          'Employer: Meridian Cloud Systems (Demo Org)',
          'Offer Reference: OFR-MCS-2026-419',
          'Candidate: Elena Vance (Demo Candidate)',
          'Role: Senior Distributed Systems Engineer',
          'Base Salary: $175,000 USD | Bonus: $26,250 | Equity: $45,000',
          'Recruiter: hr.demo@meridiancloud.test',
        ]);
        fileName = 'Resubmitted_Meridian_Offer_Copy.pdf';
        employerName = 'Meridian Cloud Systems';
        offerReferenceCode = 'OFR-MCS-2026-419-DUP';
        roleTitle = 'Senior Distributed Systems Engineer';
        issueDate = '2026-10-12';
        startDate = '2026-11-15';
        recruiterEmail = 'hr.demo@meridiancloud.test';
        baseSalary = 175000;
      } else if (preset === 'tampered') {
        const suffix = Date.now().toString().slice(-4);
        pdfText = buildSamplePdfText([
          `DEMO SUSPICIOUS OFFER SAMPLE #${suffix}`,
          'Entity: Vanguard Global Staffing Solutions',
          `Offer Reference: VGS-${suffix}`,
          'Warning: Public Gmail recruiter + inverted dates + blacklisted entity',
        ]);
        fileName = `Suspicious_Vanguard_Offer_${suffix}.pdf`;
        employerName = 'Vanguard Global Staffing Solutions';
        offerReferenceCode = `VGS-${suffix}`;
        roleTitle = 'Remote Systems Specialist';
        issueDate = '2026-11-25';
        startDate = '2026-11-10';
        recruiterEmail = 'urgent.offers.desk@gmail.com';
        baseSalary = 195000;
      } else {
        const ref = `OFR-NBL-${Date.now().toString().slice(-5)}`;
        pdfText = buildSamplePdfText([
          'DEMO OFFER LETTER - SAMPLE CLEAN UPLOAD',
          'Employer: Northstar BioLabs (Demo Org)',
          `Offer Reference: ${ref}`,
          'Role: Principal Data Engineer',
          'Recruiter: recruiting.demo@northstarbio.test',
        ]);
        fileName = `Northstar_Offer_${ref}.pdf`;
        employerName = 'Northstar BioLabs';
        offerReferenceCode = ref;
        roleTitle = 'Principal Data Engineer';
        issueDate = '2026-11-22';
        startDate = '2027-01-12';
        recruiterEmail = 'recruiting.demo@northstarbio.test';
        baseSalary = 168000;
      }

      const sha256 = await computeSha256Hex(pdfText);
      const previewUrl = textToPdfDataUrl(pdfText);
      const blacklistedIdentifiers = db.blacklist
        .filter((b) => b.status !== 'overturned')
        .map((b) => b.identifier);

      const analysis = runDemoConsistencyChecks({
        sha256,
        employerName,
        offerReferenceCode,
        recruiterEmail,
        issueDate,
        startDate,
        existingOffers: db.offers,
        companies: db.companies,
        blacklistedIdentifiers,
      });

      const offerId = uid('offer');
      const now = new Date().toISOString();

      const newOffer: Offer = {
        id: offerId,
        candidateId: user.id,
        candidateName: user.fullName,
        companyId: analysis.matchedCompany ? analysis.matchedCompany.id : null,
        declaredEmployer: employerName,
        offerReferenceCode,
        roleTitle,
        issueDate,
        startDate,
        recruiterEmail,
        fileName,
        mimeType: 'application/pdf',
        fileSizeBytes: pdfText.length,
        fileSha256: sha256,
        filePreviewUrl: previewUrl,
        isDuplicate: analysis.isDuplicate,
        duplicateOfOfferId: analysis.duplicateOfOfferId,
        extractionSource: 'demo_parser',
        extractedTextSummary:
          `[DEMO MODE — Simulated Parser] Computed Web Crypto SHA-256 (${sha256.slice(0, 12)}...) for "${fileName}". ` +
          `Simulated checks only — never constitutes genuine real-world verification.`,
        consistencyFlags: analysis.checks,
        status: analysis.recommendedStatus,
        createdAt: now,
        updatedAt: now,
        verificationHistory: [
          {
            id: uid('ov'),
            offerId,
            reviewerId: null,
            reviewerName: 'Demo Intake Parser (Simulated)',
            reviewerRole: 'system_parser',
            previousStatus: null,
            newStatus: analysis.recommendedStatus,
            reason: analysis.isDuplicate
              ? `Exact Web Crypto SHA-256 duplicate of ${analysis.duplicateOfOfferId}.`
              : analysis.recommendedStatus === 'flagged'
              ? 'Simulated screening flagged anomalies or demo blacklist hit.'
              : 'Sample offer queued for simulated Company/Admin review.',
            createdAt: now,
          },
        ],
      };

      const compRecord: CompensationRecord = {
        id: uid('comp-rec'),
        offerId,
        candidateId: user.id,
        candidateName: user.fullName,
        employerName,
        roleTitle,
        offerStatus: newOffer.status,
        currency: 'USD',
        baseSalary,
        variableBonus: 18000,
        equityValue: 25000,
        totalCtc: baseSalary + 43000,
        benefitsSummary: 'Demo Health, 401(k) Match, Annual Learning Budget',
        isPrivate: true,
        createdAt: now,
      };

      commitDb((prev) => ({
        ...prev,
        offers: [newOffer, ...prev.offers],
        compensations: [compRecord, ...prev.compensations],
        auditLogs: [
          makeAuditLog(
            user,
            'SAMPLE_OFFER_UPLOADED',
            'offer',
            offerId,
            `Tested ${preset} sample offer (SHA-256 ${sha256.slice(0, 12)}...) -> ${newOffer.status}.`
          ),
          ...prev.auditLogs,
        ],
      }));

      return newOffer;
    },
    [db, user, commitDb]
  );

  const reviewOffer = useCallback(
    (offerId: string, status: OfferStatus, reason: string): Offer => {
      if (!db || !user) throw new Error('Not signed in.');
      const target = db.offers.find((o) => o.id === offerId);
      if (!target) throw new Error('Offer not found.');

      const isAuthorizedCompany =
        user.role === 'company' && user.companyId && target.companyId === user.companyId;
      const isAuthorizedHr =
        user.role === 'hr' &&
        user.hrVerificationStatus === 'verified' &&
        user.companyId &&
        target.companyId === user.companyId;
      const isAdmin = user.role === 'admin';

      if (!isAdmin && !isAuthorizedCompany && !isAuthorizedHr) {
        throw new Error(
          'Only a Demo Admin or authorized Company/HR rep for this employer can change offer status.'
        );
      }
      if (reason.trim().length < 5) {
        throw new Error('Provide a rationale of at least 5 characters.');
      }

      const now = new Date().toISOString();
      const updatedOffer: Offer = {
        ...target,
        status,
        updatedAt: now,
        verificationHistory: [
          ...target.verificationHistory,
          {
            id: uid('ov'),
            offerId: target.id,
            reviewerId: user.id,
            reviewerName: user.fullName,
            reviewerRole: user.role === 'admin' ? 'admin' : 'company',
            previousStatus: target.status,
            newStatus: status,
            reason: `DEMO MODE (Simulated): ${reason.trim()}`,
            createdAt: now,
          },
        ],
      };

      commitDb((prev) => ({
        ...prev,
        offers: prev.offers.map((o) => (o.id === offerId ? updatedOffer : o)),
        compensations: prev.compensations.map((c) =>
          c.offerId === offerId ? { ...c, offerStatus: status } : c
        ),
        notifications: [
          makeNotification(
            target.candidateId,
            `Demo Offer ${target.offerReferenceCode} -> ${status.toUpperCase()}`,
            `${user.fullName} updated demo verification status to ${status} (simulated).`,
            'verification'
          ),
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditLog(
            user,
            `DEMO_OFFER_${status.toUpperCase()}`,
            'offer',
            target.id,
            `Simulated status change ${target.status} -> ${status}: ${reason.trim()}`
          ),
          ...prev.auditLogs,
        ],
      }));

      return updatedOffer;
    },
    [db, user, commitDb]
  );

  const grantConsent = useCallback(
    (params: {
      offerId: string;
      hrProfileId: string;
      purpose: string;
      expiresAt: string | null;
    }): SharingConsent => {
      if (!db || !user || user.role !== 'candidate') {
        throw new Error('Only candidates can grant compensation sharing consent.');
      }
      const offer = db.offers.find(
        (o) => o.id === params.offerId && o.candidateId === user.id
      );
      if (!offer) throw new Error('Offer not found in your account.');

      const comp = db.compensations.find((c) => c.offerId === offer.id);
      if (!comp) throw new Error('Compensation record not found.');

      const hrAcc = db.accounts.find(
        (a) =>
          a.id === params.hrProfileId &&
          a.role === 'hr' &&
          a.hrVerificationStatus === 'verified'
      );
      if (!hrAcc) throw new Error('Recipient must be a verified HR demo user.');

      const duplicateConsent = db.consents.find(
        (c) =>
          c.offerId === offer.id &&
          c.hrProfileId === hrAcc.id &&
          c.status === 'active'
      );
      if (duplicateConsent) {
        throw new Error('An active consent already exists for this HR user on this offer.');
      }

      const newConsent: SharingConsent = {
        id: uid('consent'),
        compensationId: comp.id,
        offerId: offer.id,
        offerReferenceCode: offer.offerReferenceCode,
        employerName: offer.declaredEmployer,
        roleTitle: offer.roleTitle,
        candidateId: user.id,
        candidateName: user.fullName,
        hrProfileId: hrAcc.id,
        hrName: hrAcc.fullName,
        hrCompanyName: hrAcc.companyName || 'Demo HR',
        purpose: params.purpose.trim() || 'Compensation benchmarking',
        status: 'active',
        grantedAt: new Date().toISOString(),
        expiresAt: params.expiresAt,
        revokedAt: null,
        accessHistory: [],
      };

      commitDb((prev) => ({
        ...prev,
        consents: [newConsent, ...prev.consents],
        notifications: [
          makeNotification(
            hrAcc.id,
            'Compensation Access Granted',
            `${user.fullName} granted you consent to view compensation for ${offer.offerReferenceCode}.`,
            'consent'
          ),
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditLog(
            user,
            'CONSENT_GRANTED',
            'sharing_consent',
            newConsent.id,
            `Granted compensation access for ${offer.offerReferenceCode} to ${hrAcc.fullName}.`
          ),
          ...prev.auditLogs,
        ],
      }));

      return newConsent;
    },
    [db, user, commitDb]
  );

  const revokeConsent = useCallback(
    (consentId: string) => {
      if (!db || !user) throw new Error('Not signed in.');
      const consent = db.consents.find((c) => c.id === consentId);
      if (!consent) throw new Error('Consent not found.');
      if (user.role !== 'admin' && consent.candidateId !== user.id) {
        throw new Error('Only the owning candidate can revoke consent.');
      }
      const now = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        consents: prev.consents.map((c) =>
          c.id === consentId ? { ...c, status: 'revoked', revokedAt: now } : c
        ),
        notifications: [
          makeNotification(
            consent.hrProfileId,
            'Compensation Access Revoked',
            `${consent.candidateName} revoked sharing consent for ${consent.offerReferenceCode}.`,
            'consent'
          ),
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditLog(
            user,
            'CONSENT_REVOKED',
            'sharing_consent',
            consentId,
            `Revoked compensation sharing consent for ${consent.hrName}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const submitFraudReport = useCallback(
    async (payload: SubmitReportPayload): Promise<FraudReport> => {
      if (!db || !user) throw new Error('Sign in first.');
      const errors = validateFraudReportFields({
        targetEntityName: payload.targetEntityName,
        targetEmailOrDomain: payload.targetEmailOrDomain,
        description: payload.description,
      });
      const firstErr = Object.values(errors)[0];
      if (firstErr) {
        throw new Error(firstErr);
      }

      const reportId = uid('rep');
      const reportCode = `FR-2026-${String(103 + db.fraudReports.length).padStart(4, '0')}`;
      const now = new Date().toISOString();

      const matchedCompany = db.companies.find(
        (c) =>
          c.name.toLowerCase() === payload.targetEntityName.trim().toLowerCase() ||
          (payload.targetEmailOrDomain &&
            payload.targetEmailOrDomain
              .toLowerCase()
              .includes(c.officialDomain.toLowerCase()))
      );

      const evidence: FraudReport['evidence'] = [];
      if (payload.evidenceFile) {
        const validated = await validateClientFile(payload.evidenceFile);
        const evId = uid('ev');
        setPreviewCache(evId, validated.previewDataUrl);
        evidence.push({
          id: evId,
          reportId,
          uploadedBy: user.id,
          fileName: validated.safeName,
          mimeType: validated.mimeType,
          fileSizeBytes: validated.sizeBytes,
          fileSha256: validated.sha256,
          filePreviewUrl: validated.previewDataUrl,
          description: payload.evidenceDescription?.trim() || 'Supporting evidence file',
          verifiedByAdmin: false,
          createdAt: now,
        });
      }

      const newReport: FraudReport = {
        id: reportId,
        reportCode,
        reporterId: user.id,
        reporterName: user.fullName,
        reporterRole: user.role,
        category: payload.category,
        targetEntityName: payload.targetEntityName.trim(),
        targetEmailOrDomain: payload.targetEmailOrDomain.trim(),
        relatedOfferId:
          payload.relatedOfferId && payload.relatedOfferId !== 'none'
            ? payload.relatedOfferId
            : null,
        relatedCompanyId: matchedCompany ? matchedCompany.id : null,
        description: payload.description.trim(),
        status: 'submitted',
        companyResponse: null,
        adminResolutionNotes: null,
        appealReason: null,
        reviewedBy: null,
        evidence,
        createdAt: now,
        updatedAt: now,
      };

      const adminNotifs = db.accounts
        .filter((a) => a.role === 'admin')
        .map((adm) =>
          makeNotification(
            adm.id,
            `New Demo Fraud Report ${reportCode}`,
            `${user.fullName} reported ${newReport.targetEntityName} (${newReport.category}).`,
            'fraud'
          )
        );

      commitDb((prev) => ({
        ...prev,
        fraudReports: [newReport, ...prev.fraudReports],
        notifications: [...adminNotifs, ...prev.notifications],
        auditLogs: [
          makeAuditLog(
            user,
            'FRAUD_REPORT_SUBMITTED',
            'fraud_report',
            reportId,
            `Submitted report ${reportCode} targeting ${newReport.targetEntityName}.`
          ),
          ...prev.auditLogs,
        ],
      }));

      return newReport;
    },
    [db, user, commitDb]
  );

  const submitCompanyReportResponse = useCallback(
    (reportId: string, response: string) => {
      if (!db || !user || user.role !== 'company') {
        throw new Error('Only Company accounts can post an official company response.');
      }
      const rep = db.fraudReports.find((r) => r.id === reportId);
      if (!rep) throw new Error('Report not found.');
      if (!user.companyId || rep.relatedCompanyId !== user.companyId) {
        throw new Error('You can only respond to reports linked to your own demo company.');
      }
      if (response.trim().length < 10) {
        throw new Error('Response must be at least 10 characters.');
      }
      commitDb((prev) => ({
        ...prev,
        fraudReports: prev.fraudReports.map((r) =>
          r.id === reportId
            ? { ...r, companyResponse: response.trim(), updatedAt: new Date().toISOString() }
            : r
        ),
        auditLogs: [
          makeAuditLog(
            user,
            'COMPANY_DISPUTE_RESPONSE',
            'fraud_report',
            reportId,
            `Posted company response on report ${reportId}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const appealFraudReport = useCallback(
    (reportId: string, appealReason: string) => {
      if (!db || !user) throw new Error('Not signed in.');
      const rep = db.fraudReports.find((r) => r.id === reportId);
      if (!rep) throw new Error('Report not found.');
      const isAuthorized =
        user.role === 'admin' ||
        rep.reporterId === user.id ||
        (user.role === 'company' && Boolean(user.companyId) && rep.relatedCompanyId === user.companyId);
      if (!isAuthorized) {
        throw new Error('You are not authorized to appeal this fraud report.');
      }
      if (rep.status !== 'resolved_confirmed' && rep.status !== 'resolved_dismissed') {
        throw new Error('Only resolved fraud reports can be appealed.');
      }
      if (appealReason.trim().length < 10) {
        throw new Error('Provide an appeal statement of at least 10 characters.');
      }
      commitDb((prev) => ({
        ...prev,
        fraudReports: prev.fraudReports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: 'appealed',
                appealReason: appealReason.trim(),
                updatedAt: new Date().toISOString(),
              }
            : r
        ),
        auditLogs: [
          makeAuditLog(
            user,
            'FRAUD_REPORT_APPEALED',
            'fraud_report',
            reportId,
            `Submitted appeal on report ${reportId}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const reviewFraudReportAdmin = useCallback(
    (params: {
      reportId: string;
      status: 'under_review' | 'resolved_confirmed' | 'resolved_dismissed';
      resolutionNotes: string;
      publishToBlacklist: boolean;
      entityType: 'Company' | 'Recruiter' | 'Domain';
    }) => {
      if (!db || !user || user.role !== 'admin') {
        throw new Error('Admin role required.');
      }
      const rep = db.fraudReports.find((r) => r.id === params.reportId);
      if (!rep) throw new Error('Report not found.');
      if (params.resolutionNotes.trim().length < 8) {
        throw new Error('Resolution notes must be at least 8 characters.');
      }
      if (params.publishToBlacklist) {
        if (params.status !== 'resolved_confirmed') {
          throw new Error('Only confirmed reports can be added to the demo blacklist.');
        }
        if (rep.evidence.length === 0) {
          throw new Error(
            'Evidence-Based Blacklist Rule: At least 1 evidence attachment is required.'
          );
        }
      }

      const now = new Date().toISOString();
      let newBlacklistEntry: BlacklistRecord | null = null;
      if (params.publishToBlacklist) {
        newBlacklistEntry = {
          id: uid('bl'),
          entityName: rep.targetEntityName,
          entityType: params.entityType,
          identifier: rep.targetEmailOrDomain || rep.targetEntityName,
          sourceReportId: rep.id,
          sourceReportCode: rep.reportCode,
          evidenceCount: rep.evidence.length,
          findingsSummary: `DEMO MODE (Simulated): ${params.resolutionNotes.trim()}`,
          confirmedBy: user.id,
          confirmedByName: user.fullName,
          status: 'confirmed',
          appealReason: null,
          appealSubmittedAt: null,
          appealResolutionNotes: null,
          confirmedAt: now,
          updatedAt: now,
        };
      }

      commitDb((prev) => ({
        ...prev,
        fraudReports: prev.fraudReports.map((r) =>
          r.id === rep.id
            ? {
                ...r,
                status: params.status,
                adminResolutionNotes: params.resolutionNotes.trim(),
                reviewedBy: user.id,
                updatedAt: now,
                evidence: r.evidence.map((ev) => ({
                  ...ev,
                  verifiedByAdmin: params.status === 'resolved_confirmed',
                })),
              }
            : r
        ),
        blacklist: newBlacklistEntry ? [newBlacklistEntry, ...prev.blacklist] : prev.blacklist,
        notifications: [
          makeNotification(
            rep.reporterId,
            `Report ${rep.reportCode} Updated`,
            `Demo Admin updated report status to ${params.status.replace('_', ' ')}.`,
            'fraud'
          ),
          ...prev.notifications,
        ],
        auditLogs: [
          ...(newBlacklistEntry
            ? [
                makeAuditLog(
                  user,
                  'DEMO_BLACKLIST_CONFIRMED',
                  'blacklist_record',
                  newBlacklistEntry.id,
                  `Added ${newBlacklistEntry.entityName} to demo blacklist from ${rep.reportCode}.`
                ),
              ]
            : []),
          makeAuditLog(
            user,
            'FRAUD_REPORT_REVIEWED',
            'fraud_report',
            rep.id,
            `Updated ${rep.reportCode} -> ${params.status}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const appealBlacklistRecord = useCallback(
    (recordId: string, appealReason: string) => {
      if (!db || !user) throw new Error('Not signed in.');
      const record = db.blacklist.find((b) => b.id === recordId);
      if (!record) throw new Error('Blacklist record not found.');
      if (record.status !== 'confirmed') {
        throw new Error('Only confirmed demo blacklist records can be appealed.');
      }
      const err = validateBlacklistAppealReason(appealReason);
      if (err) throw new Error(err);

      const now = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        blacklist: prev.blacklist.map((b) =>
          b.id === recordId
            ? {
                ...b,
                status: 'appeal_pending',
                appealReason: appealReason.trim(),
                appealSubmittedAt: now,
                updatedAt: now,
              }
            : b
        ),
        auditLogs: [
          makeAuditLog(
            user,
            'BLACKLIST_APPEAL_SUBMITTED',
            'blacklist_record',
            recordId,
            `Submitted appeal on demo blacklist entry ${recordId}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const resolveBlacklistAppeal = useCallback(
    (recordId: string, decision: 'uphold' | 'overturn', notes: string) => {
      if (!db || !user || user.role !== 'admin') throw new Error('Admin role required.');
      const record = db.blacklist.find((b) => b.id === recordId);
      if (!record) throw new Error('Blacklist record not found.');
      if (record.status !== 'appeal_pending') {
        throw new Error('Only pending appeals can be resolved.');
      }
      if (notes.trim().length < 8) {
        throw new Error('Provide appeal resolution notes (min 8 characters).');
      }
      const now = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        blacklist: prev.blacklist.map((b) =>
          b.id === recordId
            ? {
                ...b,
                status: decision === 'overturn' ? 'overturned' : 'confirmed',
                appealResolutionNotes: notes.trim(),
                updatedAt: now,
              }
            : b
        ),
        auditLogs: [
          makeAuditLog(
            user,
            decision === 'overturn' ? 'DEMO_BLACKLIST_OVERTURNED' : 'DEMO_BLACKLIST_UPHELD',
            'blacklist_record',
            recordId,
            `Admin ${decision} appeal on ${recordId}: ${notes.trim()}`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const submitHrAffiliation = useCallback(
    (params: { companyId: string; jobTitle: string; linkedinUrl: string }) => {
      if (!db || !user || user.role !== 'hr') throw new Error('HR role required.');
      const company = db.companies.find((c) => c.id === params.companyId);
      if (!company) throw new Error('Select a valid demo company.');
      if (params.linkedinUrl.trim() && !isSafeHttpUrl(params.linkedinUrl)) {
        throw new Error('Profile URL must start with http:// or https://');
      }
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === user.id
            ? {
                ...a,
                companyId: company.id,
                companyName: company.name,
                jobTitle: params.jobTitle.trim() || a.jobTitle,
                linkedinUrl: params.linkedinUrl.trim() || a.linkedinUrl,
                hrVerificationStatus: 'pending',
              }
            : a
        ),
        auditLogs: [
          makeAuditLog(
            user,
            'HR_AFFILIATION_REQUESTED',
            'profile',
            user.id,
            `Requested demo HR affiliation with ${company.name}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const uploadCompanyDoc = useCallback(
    async (file: File, documentType: string) => {
      if (!db || !user || !['company', 'admin'].includes(user.role)) {
        throw new Error('Company or Admin role required.');
      }
      if (!user.companyId) throw new Error('No company linked to your demo profile.');
      const validated = await validateClientFile(file);
      const docId = uid('cv');
      setPreviewCache(docId, validated.previewDataUrl);
      const newDoc: CompanyVerificationDoc = {
        id: docId,
        companyId: user.companyId,
        submittedBy: user.id,
        documentType: documentType.trim() || 'Demo Corporate Filing',
        fileName: validated.safeName,
        mimeType: validated.mimeType,
        fileSha256: validated.sha256,
        filePreviewUrl: validated.previewDataUrl,
        status: 'pending',
        reviewedBy: null,
        reviewNotes: null,
        submittedAt: new Date().toISOString(),
        reviewedAt: null,
      };

      commitDb((prev) => ({
        ...prev,
        companyDocs: [newDoc, ...prev.companyDocs],
        auditLogs: [
          makeAuditLog(
            user,
            'COMPANY_DOC_SUBMITTED',
            'company_verification',
            docId,
            `Uploaded ${validated.safeName} for simulated corporate verification.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const reviewCompanyAdmin = useCallback(
    (companyId: string, status: 'verified' | 'rejected', notes: string) => {
      if (!db || !user || user.role !== 'admin') throw new Error('Admin role required.');
      if (notes.trim().length < 5) {
        throw new Error('Review notes must be at least 5 characters.');
      }
      const now = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        companies: prev.companies.map((c) =>
          c.id === companyId ? { ...c, verificationStatus: status } : c
        ),
        companyDocs: prev.companyDocs.map((d) =>
          d.companyId === companyId && d.status === 'pending'
            ? {
                ...d,
                status: status === 'verified' ? 'approved' : 'rejected',
                reviewedBy: user.id,
                reviewNotes: notes.trim(),
                reviewedAt: now,
              }
            : d
        ),
        auditLogs: [
          makeAuditLog(
            user,
            `DEMO_COMPANY_${status.toUpperCase()}`,
            'company',
            companyId,
            `Updated demo company verification to ${status}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const reviewHrAccount = useCallback(
    (hrId: string, status: 'verified' | 'rejected' | 'revoked') => {
      if (!db || !user || !['company', 'admin'].includes(user.role)) {
        throw new Error('Company or Admin role required.');
      }
      const hr = db.accounts.find((a) => a.id === hrId && a.role === 'hr');
      if (!hr) throw new Error('HR profile not found.');
      if (user.role === 'company' && user.companyId !== hr.companyId) {
        throw new Error('You can only manage HR reps for your own demo company.');
      }
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === hrId ? { ...a, hrVerificationStatus: status } : a
        ),
        notifications: [
          makeNotification(
            hrId,
            `Demo HR Status: ${status.toUpperCase()}`,
            `Your demo HR authorization was updated to ${status}.`,
            'governance'
          ),
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditLog(
            user,
            `DEMO_HR_${status.toUpperCase()}`,
            'profile',
            hrId,
            `Updated HR authorization for ${hr.fullName} to ${status}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [db, user, commitDb]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (!user) return;
      commitDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id && n.userId === user.id ? { ...n, isRead: true } : n
        ),
      }));
    },
    [user, commitDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!user) return;
    commitDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === user.id ? { ...n, isRead: true } : n
      ),
    }));
  }, [user, commitDb]);

  return (
    <AuthContext.Provider
      value={{
        db,
        user,
        ready,
        loading,
        loginDemo,
        loginWithEmail,
        registerDemoAccount,
        logout,
        resetDemoData,
        updateProfile,
        getDashboardData,
        getVisibleOffers,
        getVisibleCompensations,
        getVisibleConsents,
        getVerifiedHrDirectory,
        getVisibleReports,
        getVisibleBlacklist,
        getVisibleAuditLogs,
        getUserNotifications,
        getGovernanceData,
        searchRecords,
        uploadOffer,
        uploadSampleOffer,
        reviewOffer,
        grantConsent,
        revokeConsent,
        recordHrCompensationView,
        submitFraudReport,
        submitCompanyReportResponse,
        appealFraudReport,
        reviewFraudReportAdmin,
        appealBlacklistRecord,
        resolveBlacklistAppeal,
        submitHrAffiliation,
        uploadCompanyDoc,
        reviewCompanyAdmin,
        reviewHrAccount,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
