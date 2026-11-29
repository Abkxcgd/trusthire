export type UserRole = 'candidate' | 'hr' | 'company' | 'admin';

export type HrVerificationStatus =
  | 'unsubmitted'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'revoked';

export type OfferStatus = 'pending' | 'verified' | 'flagged' | 'rejected';

export type ReportStatus =
  | 'submitted'
  | 'under_review'
  | 'resolved_confirmed'
  | 'resolved_dismissed'
  | 'appealed';

export type BlacklistStatus = 'confirmed' | 'appeal_pending' | 'overturned';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  companyId: string | null;
  companyName?: string | null;
  hrVerificationStatus: HrVerificationStatus;
  jobTitle?: string;
  linkedinUrl?: string;
  createdAt: string;
  isDemoAccount: boolean;
}

export interface Company {
  id: string;
  name: string;
  officialDomain: string;
  industry: string;
  headquarters: string;
  registrationNumber: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  ownerProfileId: string | null;
  createdAt: string;
}

export interface CompanyVerificationDoc {
  id: string;
  companyId: string;
  submittedBy: string;
  documentType: string;
  fileName: string;
  mimeType: string;
  fileSha256: string;
  filePreviewUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string | null;
  reviewNotes: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface ConsistencyCheck {
  code: string;
  label: string;
  passed: boolean;
  severity: 'info' | 'warning' | 'critical';
  detail: string;
}

export interface OfferVerificationEvent {
  id: string;
  offerId: string;
  reviewerId: string | null;
  reviewerName: string;
  reviewerRole: 'company' | 'admin' | 'system_parser';
  previousStatus: OfferStatus | null;
  newStatus: OfferStatus;
  reason: string;
  createdAt: string;
}

export interface Offer {
  id: string;
  candidateId: string;
  candidateName: string;
  companyId: string | null;
  declaredEmployer: string;
  offerReferenceCode: string;
  roleTitle: string;
  issueDate: string;
  startDate: string;
  recruiterEmail: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileSha256: string;
  filePreviewUrl?: string;
  isDuplicate: boolean;
  duplicateOfOfferId: string | null;
  extractionSource: 'demo_parser';
  extractedTextSummary: string;
  consistencyFlags: ConsistencyCheck[];
  status: OfferStatus;
  createdAt: string;
  updatedAt: string;
  verificationHistory: OfferVerificationEvent[];
}

export interface CompensationRecord {
  id: string;
  offerId: string;
  candidateId: string;
  candidateName?: string;
  employerName?: string;
  roleTitle?: string;
  offerStatus?: OfferStatus;
  currency: string;
  baseSalary: number;
  variableBonus: number;
  equityValue: number;
  totalCtc: number;
  benefitsSummary: string;
  isPrivate: boolean;
  createdAt: string;
}

export interface ConsentAccessLog {
  id: string;
  hrProfileId: string;
  hrName: string;
  accessedAt: string;
  context: string;
}

export interface SharingConsent {
  id: string;
  compensationId: string;
  offerId: string;
  offerReferenceCode: string;
  employerName: string;
  roleTitle: string;
  candidateId: string;
  candidateName: string;
  hrProfileId: string;
  hrName: string;
  hrCompanyName: string;
  purpose: string;
  status: 'active' | 'revoked' | 'expired';
  grantedAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  accessHistory: ConsentAccessLog[];
}

export interface FraudEvidence {
  id: string;
  reportId: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileSha256: string;
  filePreviewUrl?: string;
  description: string;
  verifiedByAdmin: boolean;
  createdAt: string;
}

export interface FraudReport {
  id: string;
  reportCode: string;
  reporterId: string;
  reporterName: string;
  reporterRole: UserRole;
  category:
    | 'Fake Offer Letter'
    | 'Recruiter Impersonation'
    | 'Suspicious Company'
    | 'Salary Misrepresentation'
    | 'Document Tampering';
  targetEntityName: string;
  targetEmailOrDomain: string;
  relatedOfferId: string | null;
  relatedCompanyId: string | null;
  description: string;
  status: ReportStatus;
  companyResponse: string | null;
  adminResolutionNotes: string | null;
  appealReason: string | null;
  reviewedBy: string | null;
  evidence: FraudEvidence[];
  createdAt: string;
  updatedAt: string;
}

export interface BlacklistRecord {
  id: string;
  entityName: string;
  entityType: 'Company' | 'Recruiter' | 'Domain';
  identifier: string;
  sourceReportId: string;
  sourceReportCode: string;
  evidenceCount: number;
  findingsSummary: string;
  confirmedBy: string;
  confirmedByName: string;
  status: BlacklistStatus;
  appealReason: string | null;
  appealSubmittedAt: string | null;
  appealResolutionNotes: string | null;
  confirmedAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'verification' | 'consent' | 'fraud' | 'governance' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface DashboardPayload {
  role: UserRole;
  isDemoMode: true;
  stats: {
    totalOffers: number;
    verifiedOffers: number;
    pendingOffers: number;
    flaggedOffers: number;
    rejectedOffers: number;
    fraudReports: number;
    confirmedBlacklist: number;
    activeConsents: number;
  };
  monthlySeries: Array<{
    month: string;
    verified: number;
    pending: number;
    flagged: number;
  }>;
  recentActivities: AuditLog[];
}

export interface DemoDatabase {
  accounts: Array<UserProfile & { demoPassword: string }>;
  companies: Company[];
  companyDocs: CompanyVerificationDoc[];
  offers: Offer[];
  compensations: CompensationRecord[];
  consents: SharingConsent[];
  fraudReports: FraudReport[];
  blacklist: BlacklistRecord[];
  auditLogs: AuditLog[];
  notifications: AppNotification[];
}
