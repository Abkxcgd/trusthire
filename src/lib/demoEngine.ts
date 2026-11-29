import type {
  AppNotification,
  AuditLog,
  Company,
  CompensationRecord,
  ConsistencyCheck,
  DemoDatabase,
  Offer,
  UserProfile,
} from '@/src/types/trusthire';
import { isSafePreviewDataUrl } from '@/src/lib/validation';

export const DEMO_STORAGE_KEY = 'trusthire_demo_state_v1';
export const DEMO_ACTIVE_USER_KEY = 'trusthire_demo_active_user_v1';
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// Ephemeral in-memory fallback map for large file previews (>1.2MB) that shouldn't bloat localStorage
const memoryPreviewCache = new Map<string, string>();

export function setPreviewCache(key: string, dataUrl: string) {
  memoryPreviewCache.set(key, dataUrl);
}

export function getPreviewUrl(key: string, storedUrl?: string): string | undefined {
  return memoryPreviewCache.get(key) || storedUrl;
}

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Generates a real valid minimal PDF blob and Data URL so PDF previews render natively in browsers.
 */
export function buildSamplePdfText(lines: string[]): string {
  const escaped = lines.map((l) => l.replace(/[()\\]/g, '').slice(0, 76));
  const streamLines = escaped
    .map((line, idx) => `BT /F1 ${idx === 0 ? 14 : 11} Tf 48 ${730 - idx * 24} Td (${line}) Tj ET`)
    .join('\n');

  return `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${streamLines.length} >> stream
${streamLines}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000400 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
470
%%EOF`;
}

export function textToPdfDataUrl(pdfText: string): string {
  const bytes = new TextEncoder().encode(pdfText);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:application/pdf;base64,${btoa(binary)}`;
}

async function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    try {
      return await blob.arrayBuffer();
    } catch {
      // Fallback to FileReader below if environment Blob.arrayBuffer fails
    }
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error('Unable to read binary file bytes.'));
    reader.readAsArrayBuffer(blob);
  });
}

/**
 * Computes a real cryptographic SHA-256 hash using the browser's Web Crypto API.
 */
export async function computeSha256Hex(
  input: Blob | ArrayBuffer | Uint8Array | string
): Promise<string> {
  let bytes: Uint8Array;
  if (typeof input === 'string') {
    bytes = new TextEncoder().encode(input);
  } else if (input instanceof Uint8Array) {
    bytes = input;
  } else if (input instanceof ArrayBuffer) {
    bytes = new Uint8Array(input);
  } else {
    const buf = await readBlobAsArrayBuffer(input);
    bytes = new Uint8Array(buf);
  }
  const cleanCopy = new Uint8Array(bytes.byteLength);
  cleanCopy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', cleanCopy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const EXTENSION_MIME_MAP: Record<string, 'application/pdf' | 'image/jpeg' | 'image/png'> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

/**
 * Client-side binary magic-byte + extension + MIME + size validation for PDF, JPG, PNG files.
 */
export async function validateClientFile(file: File): Promise<{
  safeName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  sha256: string;
  previewDataUrl: string;
}> {
  if (!file || file.size === 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 5 MB demo upload limit.');
  }

  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'] as const;
  if (!allowedTypes.includes(file.type as (typeof allowedTypes)[number])) {
    throw new Error('Only PDF, JPG, and PNG files are supported.');
  }

  const lowerName = file.name.toLowerCase();
  const matchedExt = Object.keys(EXTENSION_MIME_MAP).find((ext) => lowerName.endsWith(ext));
  if (!matchedExt || EXTENSION_MIME_MAP[matchedExt] !== file.type) {
    throw new Error('File extension does not match its declared PDF, JPG, or PNG format.');
  }

  const headerSlice = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 8)));
  const isPdf =
    file.type === 'application/pdf' &&
    headerSlice[0] === 0x25 &&
    headerSlice[1] === 0x50 &&
    headerSlice[2] === 0x44 &&
    headerSlice[3] === 0x46; // %PDF
  const isJpeg =
    file.type === 'image/jpeg' &&
    headerSlice[0] === 0xff &&
    headerSlice[1] === 0xd8 &&
    headerSlice[2] === 0xff;
  const isPng =
    file.type === 'image/png' &&
    headerSlice[0] === 0x89 &&
    headerSlice[1] === 0x50 &&
    headerSlice[2] === 0x4e &&
    headerSlice[3] === 0x47;

  if (!isPdf && !isJpeg && !isPng) {
    throw new Error(
      'File signature does not match a valid PDF, JPG, or PNG document.'
    );
  }

  const sha256 = await computeSha256Hex(file);
  const previewDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file preview.'));
    reader.readAsDataURL(file);
  });

  if (!isSafePreviewDataUrl(previewDataUrl)) {
    throw new Error('Generated preview URL failed safety validation.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);

  return {
    safeName,
    mimeType: file.type as 'application/pdf' | 'image/jpeg' | 'image/png',
    sizeBytes: file.size,
    sha256,
    previewDataUrl,
  };
}

/**
 * Deterministic simulated consistency screening.
 * Clearly labelled Demo Mode logic — never marks an offer "verified" automatically.
 */
export function runDemoConsistencyChecks(params: {
  sha256: string;
  employerName: string;
  offerReferenceCode: string;
  recruiterEmail: string;
  issueDate: string;
  startDate: string;
  existingOffers: Offer[];
  companies: Company[];
  blacklistedIdentifiers: string[];
}): {
  checks: ConsistencyCheck[];
  isDuplicate: boolean;
  duplicateOfOfferId: string | null;
  matchedCompany: Company | null;
  recommendedStatus: 'pending' | 'flagged';
} {
  const {
    sha256,
    employerName,
    offerReferenceCode,
    recruiterEmail,
    issueDate,
    startDate,
    existingOffers,
    companies,
    blacklistedIdentifiers,
  } = params;

  const checks: ConsistencyCheck[] = [];

  // 1. Web Crypto SHA-256 Duplicate File Detection
  const dup = existingOffers.find((o) => o.fileSha256 === sha256);
  const isDuplicate = Boolean(dup);
  checks.push({
    code: 'SHA256_DUPLICATE',
    label: 'Web Crypto SHA-256 Duplicate Check',
    passed: !isDuplicate,
    severity: isDuplicate ? 'critical' : 'info',
    detail: isDuplicate
      ? `Exact SHA-256 file match with existing demo offer ${dup!.offerReferenceCode} (${dup!.declaredEmployer}).`
      : `Unique SHA-256 hash (${sha256.slice(0, 14)}...). No duplicate file detected in local storage.`,
  });

  // 2. Employer Registry & Recruiter Email Domain Check (Simulated)
  const matchedCompany =
    companies.find(
      (c) =>
        c.name.toLowerCase() === employerName.trim().toLowerCase() ||
        (recruiterEmail &&
          recruiterEmail.toLowerCase().endsWith(`@${c.officialDomain.toLowerCase()}`))
    ) || null;

  const recDomain = recruiterEmail.includes('@')
    ? recruiterEmail.split('@')[1]?.toLowerCase() || ''
    : '';
  const freeMail = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'proton.me'];
  const isFreeMail = freeMail.includes(recDomain);
  const domainAligned =
    Boolean(matchedCompany) && recDomain === matchedCompany!.officialDomain.toLowerCase();

  checks.push({
    code: 'DOMAIN_ALIGNMENT',
    label: 'Simulated Domain & Employer Check',
    passed: domainAligned && !isFreeMail,
    severity: isFreeMail
      ? 'critical'
      : matchedCompany && !domainAligned
      ? 'critical'
      : matchedCompany
      ? 'info'
      : 'warning',
    detail: isFreeMail
      ? `Recruiter email uses public webmail (${recDomain}) rather than a corporate domain.`
      : matchedCompany && domainAligned
      ? `Recruiter domain (${recDomain}) matches demo registry domain for ${matchedCompany.name}.`
      : matchedCompany
      ? `Recruiter domain (${recDomain || 'missing'}) does not match ${matchedCompany.name}'s demo domain (${matchedCompany.officialDomain}).`
      : `Employer "${employerName}" is not in the demo corporate list; requires simulated Company/Admin review.`,
  });

  // 3. Date Chronology Check
  const iTs = Date.parse(issueDate);
  const sTs = Date.parse(startDate);
  const datesValid = !Number.isNaN(iTs) && !Number.isNaN(sTs) && sTs >= iTs;
  checks.push({
    code: 'DATE_CHRONOLOGY',
    label: 'Issue & Start Date Chronology',
    passed: datesValid,
    severity: datesValid ? 'info' : 'warning',
    detail: datesValid
      ? `Issue date (${issueDate}) precedes start date (${startDate}).`
      : `Chronology anomaly: start date (${startDate}) precedes issue date (${issueDate}).`,
  });

  // 4. Offer Reference Code Format
  const codeValid = /^[A-Z0-9-]{5,32}$/i.test(offerReferenceCode.trim());
  checks.push({
    code: 'OFFER_ID_FORMAT',
    label: 'Offer Reference Format Check',
    passed: codeValid,
    severity: codeValid ? 'info' : 'warning',
    detail: codeValid
      ? `Reference code "${offerReferenceCode}" matches standard format.`
      : `Reference code "${offerReferenceCode}" appears malformed or incomplete.`,
  });

  // 5. Demo Blacklist Screen
  const blHit = blacklistedIdentifiers.some(
    (id) =>
      id.toLowerCase() === employerName.trim().toLowerCase() ||
      (recDomain && id.toLowerCase() === recDomain) ||
      (recruiterEmail && id.toLowerCase() === recruiterEmail.trim().toLowerCase())
  );
  checks.push({
    code: 'BLACKLIST_SCREEN',
    label: 'Demo Evidence Blacklist Screening',
    passed: !blHit,
    severity: blHit ? 'critical' : 'info',
    detail: blHit
      ? `Matches an entity in the demo evidence-based blacklist.`
      : `No match found in demo blacklist records.`,
  });

  const criticalFail = checks.some((c) => !c.passed && c.severity === 'critical');
  const multiWarn = checks.filter((c) => !c.passed).length >= 2;

  return {
    checks,
    isDuplicate,
    duplicateOfOfferId: dup ? dup.id : null,
    matchedCompany,
    recommendedStatus: criticalFail || multiWarn ? 'flagged' : 'pending',
  };
}

export async function createInitialDemoDatabase(): Promise<DemoDatabase> {
  // Sample PDFs generated locally with real SHA-256 hashes via Web Crypto API
  const pdf1 = buildSamplePdfText([
    'DEMO OFFER LETTER - NOT GENUINELY VERIFIED',
    'Employer: Meridian Cloud Systems (Demo Org)',
    'Offer Reference: OFR-MCS-2026-419',
    'Candidate: Elena Vance (Demo Candidate)',
    'Role: Senior Distributed Systems Engineer',
    'Base Salary: $175,000 USD | Bonus: $26,250 | Equity: $45,000',
    'Recruiter: hr.demo@meridiancloud.test',
  ]);
  const pdf2 = buildSamplePdfText([
    'DEMO OFFER LETTER - PENDING REVIEW',
    'Employer: Northstar BioLabs (Demo Org)',
    'Offer Reference: OFR-NBL-2026-882',
    'Candidate: Elena Vance (Demo Candidate)',
    'Role: Staff Platform Architect',
    'Base Salary: $162,000 USD | Bonus: $18,000 | Equity: $30,000',
    'Recruiter: recruiting.demo@northstarbio.test',
  ]);
  const pdf3 = buildSamplePdfText([
    'DEMO SUSPICIOUS OFFER SAMPLE (SIMULATED FRAUD TEST)',
    'Entity: Vanguard Global Staffing Solutions',
    'Offer Reference: OFR-VGS-991',
    'Notice: Requests $450 refundable laptop deposit via wire transfer',
    'Recruiter: vanguard.hr.hiring@gmail.com',
  ]);
  const pdf4 = buildSamplePdfText([
    'DEMO IMPERSONATION SAMPLE (SIMULATED)',
    'Claimed Employer: Meridian Cloud Systems',
    'Offer Reference: OFR-MCS-2026-000',
    'Lookalike Domain: meridian-careers-portal.test',
  ]);
  const ev1Pdf = buildSamplePdfText([
    'DEMO FRAUD EVIDENCE PACKET - FR-2026-0101',
    'Advance-Fee Wire Invoice ($450 Equipment Deposit)',
    'Originating Email: vanguard.hr.hiring@gmail.com',
  ]);
  const ev2Pdf = buildSamplePdfText([
    'DEMO FRAUD EVIDENCE PACKET - FR-2026-0102',
    'Lookalike Domain Header Analysis: meridian-careers-portal.test',
    'Official Corporate Domain: meridiancloud.test',
  ]);
  const comp1Pdf = buildSamplePdfText([
    'DEMO CORPORATE FILING - MERIDIAN CLOUD SYSTEMS',
    'Registration: WA-REG-884120 (Fictional Demo Record)',
  ]);
  const comp2Pdf = buildSamplePdfText([
    'DEMO CORPORATE FILING - APEX FINTECH GROUP',
    'Registration: IL-REG-309412 (Fictional Demo Record)',
  ]);

  const [h1, h2, h3, h4, hev1, hev2, hc1, hc2] = await Promise.all([
    computeSha256Hex(pdf1),
    computeSha256Hex(pdf2),
    computeSha256Hex(pdf3),
    computeSha256Hex(pdf4),
    computeSha256Hex(ev1Pdf),
    computeSha256Hex(ev2Pdf),
    computeSha256Hex(comp1Pdf),
    computeSha256Hex(comp2Pdf),
  ]);

  return {
    companies: [
      {
        id: 'comp-meridian',
        name: 'Meridian Cloud Systems',
        officialDomain: 'meridiancloud.test',
        industry: 'Enterprise Cloud Infrastructure (Demo)',
        headquarters: 'Seattle, WA',
        registrationNumber: 'DEMO-WA-884120',
        verificationStatus: 'verified',
        ownerProfileId: 'user-company-1',
        createdAt: '2026-08-14T09:00:00Z',
      },
      {
        id: 'comp-northstar',
        name: 'Northstar BioLabs',
        officialDomain: 'northstarbio.test',
        industry: 'Biotechnology & Diagnostics (Demo)',
        headquarters: 'Boston, MA',
        registrationNumber: 'DEMO-MA-552910',
        verificationStatus: 'verified',
        ownerProfileId: null,
        createdAt: '2026-09-02T11:30:00Z',
      },
      {
        id: 'comp-apex',
        name: 'Apex FinTech Group',
        officialDomain: 'apexfintech.test',
        industry: 'Financial Technology (Demo)',
        headquarters: 'Chicago, IL',
        registrationNumber: 'DEMO-IL-309412',
        verificationStatus: 'pending',
        ownerProfileId: null,
        createdAt: '2026-11-18T14:20:00Z',
      },
    ],
    accounts: [
      {
        id: 'user-candidate-1',
        email: 'candidate.demo@trusthire-demo.test',
        fullName: 'Elena Vance (Demo Candidate)',
        role: 'candidate',
        companyId: null,
        companyName: null,
        hrVerificationStatus: 'unsubmitted',
        jobTitle: 'Senior Distributed Systems Engineer',
        createdAt: '2026-10-01T08:00:00Z',
        isDemoAccount: true,
        demoPassword: 'demo',
      },
      {
        id: 'user-hr-1',
        email: 'hr.demo@meridiancloud.test',
        fullName: 'Marcus Chen (Demo HR)',
        role: 'hr',
        companyId: 'comp-meridian',
        companyName: 'Meridian Cloud Systems',
        hrVerificationStatus: 'verified',
        jobTitle: 'Principal Talent Partner',
        linkedinUrl: 'https://example.test/in/marcus-chen-demo',
        createdAt: '2026-09-10T08:00:00Z',
        isDemoAccount: true,
        demoPassword: 'demo',
      },
      {
        id: 'user-hr-2',
        email: 'recruiting.demo@northstarbio.test',
        fullName: 'Priya Nair (Demo HR)',
        role: 'hr',
        companyId: 'comp-northstar',
        companyName: 'Northstar BioLabs',
        hrVerificationStatus: 'verified',
        jobTitle: 'Lead Technical Recruiter',
        linkedinUrl: 'https://example.test/in/priya-nair-demo',
        createdAt: '2026-09-18T08:00:00Z',
        isDemoAccount: true,
        demoPassword: 'demo',
      },
      {
        id: 'user-hr-3',
        email: 'talent.pending@apexfintech.test',
        fullName: 'David Okafor (Pending HR)',
        role: 'hr',
        companyId: 'comp-apex',
        companyName: 'Apex FinTech Group',
        hrVerificationStatus: 'pending',
        jobTitle: 'Talent Acquisition Specialist',
        createdAt: '2026-11-20T10:15:00Z',
        isDemoAccount: true,
        demoPassword: 'demo',
      },
      {
        id: 'user-company-1',
        email: 'compliance.demo@meridiancloud.test',
        fullName: 'Meridian Talent Compliance (Demo)',
        role: 'company',
        companyId: 'comp-meridian',
        companyName: 'Meridian Cloud Systems',
        hrVerificationStatus: 'verified',
        jobTitle: 'Director of People Operations',
        createdAt: '2026-08-14T09:05:00Z',
        isDemoAccount: true,
        demoPassword: 'demo',
      },
      {
        id: 'user-admin-1',
        email: 'trust.admin@trusthire-demo.test',
        fullName: 'Sarah Lindqvist (Demo Admin)',
        role: 'admin',
        companyId: null,
        companyName: 'TrustHire Demo Governance',
        hrVerificationStatus: 'verified',
        jobTitle: 'Lead Trust & Safety Reviewer',
        createdAt: '2026-08-01T08:00:00Z',
        isDemoAccount: true,
        demoPassword: 'demo',
      },
    ],
    companyDocs: [
      {
        id: 'cv-1',
        companyId: 'comp-meridian',
        submittedBy: 'user-company-1',
        documentType: 'Simulated Corporate Filing',
        fileName: 'meridian_demo_filing.pdf',
        mimeType: 'application/pdf',
        fileSha256: hc1,
        filePreviewUrl: textToPdfDataUrl(comp1Pdf),
        status: 'approved',
        reviewedBy: 'user-admin-1',
        reviewNotes: 'DEMO MODE: Sample corporate filing approved for demonstration only.',
        submittedAt: '2026-08-14T09:15:00Z',
        reviewedAt: '2026-08-15T10:00:00Z',
      },
      {
        id: 'cv-2',
        companyId: 'comp-apex',
        submittedBy: 'user-hr-3',
        documentType: 'Simulated Business Registration',
        fileName: 'apex_fintech_demo_filing.pdf',
        mimeType: 'application/pdf',
        fileSha256: hc2,
        filePreviewUrl: textToPdfDataUrl(comp2Pdf),
        status: 'pending',
        reviewedBy: null,
        reviewNotes: null,
        submittedAt: '2026-11-18T14:25:00Z',
        reviewedAt: null,
      },
    ],
    offers: [
      {
        id: 'offer-1',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        companyId: 'comp-meridian',
        declaredEmployer: 'Meridian Cloud Systems',
        offerReferenceCode: 'OFR-MCS-2026-419',
        roleTitle: 'Senior Distributed Systems Engineer',
        issueDate: '2026-10-12',
        startDate: '2026-11-15',
        recruiterEmail: 'hr.demo@meridiancloud.test',
        fileName: 'Meridian_Offer_OFR-MCS-2026-419.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: pdf1.length,
        fileSha256: h1,
        filePreviewUrl: textToPdfDataUrl(pdf1),
        isDuplicate: false,
        duplicateOfOfferId: null,
        extractionSource: 'demo_parser',
        extractedTextSummary:
          '[DEMO MODE — Simulated Parser] Extracted sample fields for OFR-MCS-2026-419. This is simulated demonstration data, not real legal verification.',
        consistencyFlags: [
          {
            code: 'SHA256_DUPLICATE',
            label: 'Web Crypto SHA-256 Duplicate Check',
            passed: true,
            severity: 'info',
            detail: `Unique SHA-256 fingerprint (${h1.slice(0, 14)}...).`,
          },
          {
            code: 'DOMAIN_ALIGNMENT',
            label: 'Simulated Domain & Employer Check',
            passed: true,
            severity: 'info',
            detail: 'Recruiter domain (meridiancloud.test) matches demo employer domain.',
          },
          {
            code: 'DATE_CHRONOLOGY',
            label: 'Issue & Start Date Chronology',
            passed: true,
            severity: 'info',
            detail: 'Issue date (2026-10-12) precedes start date (2026-11-15).',
          },
        ],
        status: 'verified',
        createdAt: '2026-10-12T15:30:00Z',
        updatedAt: '2026-10-13T11:20:00Z',
        verificationHistory: [
          {
            id: 'ov-1',
            offerId: 'offer-1',
            reviewerId: null,
            reviewerName: 'Demo Intake Parser (Simulated)',
            reviewerRole: 'system_parser',
            previousStatus: null,
            newStatus: 'pending',
            reason: 'SHA-256 hash recorded in localStorage; awaiting simulated employer review.',
            createdAt: '2026-10-12T15:30:00Z',
          },
          {
            id: 'ov-2',
            offerId: 'offer-1',
            reviewerId: 'user-company-1',
            reviewerName: 'Meridian Talent Compliance (Demo)',
            reviewerRole: 'company',
            previousStatus: 'pending',
            newStatus: 'verified',
            reason: 'DEMO MODE: Simulated confirmation of sample offer OFR-MCS-2026-419.',
            createdAt: '2026-10-13T11:20:00Z',
          },
        ],
      },
      {
        id: 'offer-2',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        companyId: 'comp-northstar',
        declaredEmployer: 'Northstar BioLabs',
        offerReferenceCode: 'OFR-NBL-2026-882',
        roleTitle: 'Staff Platform Architect',
        issueDate: '2026-11-19',
        startDate: '2027-01-05',
        recruiterEmail: 'recruiting.demo@northstarbio.test',
        fileName: 'Northstar_Offer_OFR-NBL-2026-882.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: pdf2.length,
        fileSha256: h2,
        filePreviewUrl: textToPdfDataUrl(pdf2),
        isDuplicate: false,
        duplicateOfOfferId: null,
        extractionSource: 'demo_parser',
        extractedTextSummary:
          '[DEMO MODE — Simulated Parser] Extracted sample offer OFR-NBL-2026-882 for Northstar BioLabs. Pending simulated review.',
        consistencyFlags: [
          {
            code: 'SHA256_DUPLICATE',
            label: 'Web Crypto SHA-256 Duplicate Check',
            passed: true,
            severity: 'info',
            detail: `Unique SHA-256 fingerprint (${h2.slice(0, 14)}...).`,
          },
          {
            code: 'DOMAIN_ALIGNMENT',
            label: 'Simulated Domain & Employer Check',
            passed: true,
            severity: 'info',
            detail: 'Recruiter domain (northstarbio.test) matches demo employer domain.',
          },
        ],
        status: 'pending',
        createdAt: '2026-11-20T09:10:00Z',
        updatedAt: '2026-11-20T09:10:00Z',
        verificationHistory: [
          {
            id: 'ov-3',
            offerId: 'offer-2',
            reviewerId: null,
            reviewerName: 'Demo Intake Parser (Simulated)',
            reviewerRole: 'system_parser',
            previousStatus: null,
            newStatus: 'pending',
            reason: 'Simulated intake completed; awaiting Company or Admin demo review.',
            createdAt: '2026-11-20T09:10:00Z',
          },
        ],
      },
      {
        id: 'offer-3',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        companyId: null,
        declaredEmployer: 'Vanguard Global Staffing Solutions',
        offerReferenceCode: 'OFR-VGS-991',
        roleTitle: 'Remote Cloud Operations Lead',
        issueDate: '2026-11-16',
        startDate: '2026-11-10',
        recruiterEmail: 'vanguard.hr.hiring@gmail.com',
        fileName: 'Vanguard_Staffing_Offer_991.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: pdf3.length,
        fileSha256: h3,
        filePreviewUrl: textToPdfDataUrl(pdf3),
        isDuplicate: false,
        duplicateOfOfferId: null,
        extractionSource: 'demo_parser',
        extractedTextSummary:
          '[DEMO MODE — Simulated Screening] Flagged for public webmail recruiter domain, inverted dates, and demo blacklist match.',
        consistencyFlags: [
          {
            code: 'DOMAIN_ALIGNMENT',
            label: 'Simulated Domain & Employer Check',
            passed: false,
            severity: 'critical',
            detail: 'Recruiter email uses public webmail (gmail.com) instead of a corporate domain.',
          },
          {
            code: 'DATE_CHRONOLOGY',
            label: 'Issue & Start Date Chronology',
            passed: false,
            severity: 'warning',
            detail: 'Start date (2026-11-10) precedes issue date (2026-11-16).',
          },
          {
            code: 'BLACKLIST_SCREEN',
            label: 'Demo Evidence Blacklist Screening',
            passed: false,
            severity: 'critical',
            detail: 'Matches simulated demo blacklist record for Vanguard Global Staffing Solutions.',
          },
        ],
        status: 'flagged',
        createdAt: '2026-11-17T13:45:00Z',
        updatedAt: '2026-11-17T13:45:00Z',
        verificationHistory: [
          {
            id: 'ov-4',
            offerId: 'offer-3',
            reviewerId: null,
            reviewerName: 'Demo Intake Parser (Simulated)',
            reviewerRole: 'system_parser',
            previousStatus: null,
            newStatus: 'flagged',
            reason: 'Simulated screening flagged webmail address, inverted dates, and demo blacklist match.',
            createdAt: '2026-11-17T13:45:00Z',
          },
        ],
      },
      {
        id: 'offer-4',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        companyId: 'comp-meridian',
        declaredEmployer: 'Meridian Cloud Systems',
        offerReferenceCode: 'OFR-MCS-2026-000',
        roleTitle: 'Principal Security Architect',
        issueDate: '2026-11-05',
        startDate: '2026-12-01',
        recruiterEmail: 'spoofed.offers@meridian-careers-portal.test',
        fileName: 'Meridian_Draft_OFR-MCS-2026-000.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: pdf4.length,
        fileSha256: h4,
        filePreviewUrl: textToPdfDataUrl(pdf4),
        isDuplicate: false,
        duplicateOfOfferId: null,
        extractionSource: 'demo_parser',
        extractedTextSummary:
          '[DEMO MODE — Simulated Screening] Lookalike domain meridian-careers-portal.test does not match meridiancloud.test.',
        consistencyFlags: [
          {
            code: 'DOMAIN_ALIGNMENT',
            label: 'Simulated Domain & Employer Check',
            passed: false,
            severity: 'critical',
            detail:
              'Recruiter domain (meridian-careers-portal.test) does not match demo domain (meridiancloud.test).',
          },
        ],
        status: 'rejected',
        createdAt: '2026-11-05T16:10:00Z',
        updatedAt: '2026-11-06T09:40:00Z',
        verificationHistory: [
          {
            id: 'ov-5',
            offerId: 'offer-4',
            reviewerId: null,
            reviewerName: 'Demo Intake Parser (Simulated)',
            reviewerRole: 'system_parser',
            previousStatus: null,
            newStatus: 'flagged',
            reason: 'Lookalike recruiter domain mismatch detected in simulated intake.',
            createdAt: '2026-11-05T16:10:00Z',
          },
          {
            id: 'ov-6',
            offerId: 'offer-4',
            reviewerId: 'user-company-1',
            reviewerName: 'Meridian Talent Compliance (Demo)',
            reviewerRole: 'company',
            previousStatus: 'flagged',
            newStatus: 'rejected',
            reason: 'DEMO MODE: Sample offer rejected due to lookalike domain.',
            createdAt: '2026-11-06T09:40:00Z',
          },
        ],
      },
    ],
    compensations: [
      {
        id: 'comp-rec-1',
        offerId: 'offer-1',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        employerName: 'Meridian Cloud Systems',
        roleTitle: 'Senior Distributed Systems Engineer',
        offerStatus: 'verified',
        currency: 'USD',
        baseSalary: 175000,
        variableBonus: 26250,
        equityValue: 45000,
        totalCtc: 246250,
        benefitsSummary: 'Demo PPO Health, 5% 401(k) Match, $3,000 Annual Learning Budget',
        isPrivate: true,
        createdAt: '2026-10-12T15:30:00Z',
      },
      {
        id: 'comp-rec-2',
        offerId: 'offer-2',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        employerName: 'Northstar BioLabs',
        roleTitle: 'Staff Platform Architect',
        offerStatus: 'pending',
        currency: 'USD',
        baseSalary: 162000,
        variableBonus: 18000,
        equityValue: 30000,
        totalCtc: 210000,
        benefitsSummary: 'Medical/Dental/Vision, 4% 401(k) Match, Relocation Stipend',
        isPrivate: true,
        createdAt: '2026-11-20T09:10:00Z',
      },
    ],
    consents: [
      {
        id: 'consent-1',
        compensationId: 'comp-rec-1',
        offerId: 'offer-1',
        offerReferenceCode: 'OFR-MCS-2026-419',
        employerName: 'Meridian Cloud Systems',
        roleTitle: 'Senior Distributed Systems Engineer',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        hrProfileId: 'user-hr-1',
        hrName: 'Marcus Chen (Demo HR)',
        hrCompanyName: 'Meridian Cloud Systems',
        purpose: 'Competing offer benchmarking & final compensation review (Demo)',
        status: 'active',
        grantedAt: '2026-10-14T10:00:00Z',
        expiresAt: '2026-12-31T23:59:59Z',
        revokedAt: null,
        accessHistory: [
          {
            id: 'acc-1',
            hrProfileId: 'user-hr-1',
            hrName: 'Marcus Chen (Demo HR)',
            accessedAt: '2026-10-14T14:22:00Z',
            context: 'Viewed consented demo compensation breakdown',
          },
        ],
      },
      {
        id: 'consent-2',
        compensationId: 'comp-rec-1',
        offerId: 'offer-1',
        offerReferenceCode: 'OFR-MCS-2026-419',
        employerName: 'Meridian Cloud Systems',
        roleTitle: 'Senior Distributed Systems Engineer',
        candidateId: 'user-candidate-1',
        candidateName: 'Elena Vance (Demo Candidate)',
        hrProfileId: 'user-hr-2',
        hrName: 'Priya Nair (Demo HR)',
        hrCompanyName: 'Northstar BioLabs',
        purpose: 'Initial salary matching review (Demo)',
        status: 'revoked',
        grantedAt: '2026-11-01T09:00:00Z',
        expiresAt: '2026-12-01T23:59:59Z',
        revokedAt: '2026-11-18T16:40:00Z',
        accessHistory: [
          {
            id: 'acc-2',
            hrProfileId: 'user-hr-2',
            hrName: 'Priya Nair (Demo HR)',
            accessedAt: '2026-11-02T11:05:00Z',
            context: 'Viewed consented demo compensation breakdown',
          },
        ],
      },
    ],
    fraudReports: [
      {
        id: 'rep-1',
        reportCode: 'FR-2026-0101',
        reporterId: 'user-candidate-1',
        reporterName: 'Elena Vance (Demo Candidate)',
        reporterRole: 'candidate',
        category: 'Fake Offer Letter',
        targetEntityName: 'Vanguard Global Staffing Solutions',
        targetEmailOrDomain: 'vanguard.hr.hiring@gmail.com',
        relatedOfferId: 'offer-3',
        relatedCompanyId: null,
        description:
          'Demo sample: Unsolicited offer letter requesting a $450 refundable laptop deposit via wire transfer before onboarding.',
        status: 'resolved_confirmed',
        companyResponse: null,
        adminResolutionNotes:
          'DEMO MODE: Simulated confirmation of advance-fee scam after reviewing attached sample invoice.',
        appealReason: null,
        reviewedBy: 'user-admin-1',
        evidence: [
          {
            id: 'ev-1',
            reportId: 'rep-1',
            uploadedBy: 'user-candidate-1',
            fileName: 'vanguard_wire_fee_demo.pdf',
            mimeType: 'application/pdf',
            fileSizeBytes: ev1Pdf.length,
            fileSha256: hev1,
            filePreviewUrl: textToPdfDataUrl(ev1Pdf),
            description: 'Simulated advance-fee invoice and SMTP header trace',
            verifiedByAdmin: true,
            createdAt: '2026-11-17T14:00:00Z',
          },
        ],
        createdAt: '2026-11-17T14:00:00Z',
        updatedAt: '2026-11-18T10:30:00Z',
      },
      {
        id: 'rep-2',
        reportCode: 'FR-2026-0102',
        reporterId: 'user-company-1',
        reporterName: 'Meridian Talent Compliance (Demo)',
        reporterRole: 'company',
        category: 'Recruiter Impersonation',
        targetEntityName: 'Meridian Careers Portal (Lookalike)',
        targetEmailOrDomain: 'meridian-careers-portal.test',
        relatedOfferId: 'offer-4',
        relatedCompanyId: 'comp-meridian',
        description:
          'Demo sample: Unauthorized third party sending fabricated offer letters from lookalike domain meridian-careers-portal.test.',
        status: 'under_review',
        companyResponse:
          'Demo Statement: Meridian Cloud Systems only uses @meridiancloud.test.',
        adminResolutionNotes: 'DEMO MODE: Reviewing domain evidence and sample offer-4.',
        appealReason: null,
        reviewedBy: 'user-admin-1',
        evidence: [
          {
            id: 'ev-2',
            reportId: 'rep-2',
            uploadedBy: 'user-company-1',
            fileName: 'meridian_lookalike_demo.pdf',
            mimeType: 'application/pdf',
            fileSizeBytes: ev2Pdf.length,
            fileSha256: hev2,
            filePreviewUrl: textToPdfDataUrl(ev2Pdf),
            description: 'Simulated lookalike domain header analysis',
            verifiedByAdmin: true,
            createdAt: '2026-11-19T11:20:00Z',
          },
        ],
        createdAt: '2026-11-19T11:20:00Z',
        updatedAt: '2026-11-20T08:15:00Z',
      },
    ],
    blacklist: [
      {
        id: 'bl-1',
        entityName: 'Vanguard Global Staffing Solutions',
        entityType: 'Company',
        identifier: 'Vanguard Global Staffing Solutions',
        sourceReportId: 'rep-1',
        sourceReportCode: 'FR-2026-0101',
        evidenceCount: 1,
        findingsSummary:
          'DEMO MODE (Simulated Record): Fictional entity flagged for advance-fee recruitment scam with 1 attached sample evidence file.',
        confirmedBy: 'user-admin-1',
        confirmedByName: 'Sarah Lindqvist (Demo Admin)',
        status: 'confirmed',
        appealReason: null,
        appealSubmittedAt: null,
        appealResolutionNotes: null,
        confirmedAt: '2026-11-18T10:35:00Z',
        updatedAt: '2026-11-18T10:35:00Z',
      },
      {
        id: 'bl-2',
        entityName: 'meridian-careers-portal.test',
        entityType: 'Domain',
        identifier: 'meridian-careers-portal.test',
        sourceReportId: 'rep-2',
        sourceReportCode: 'FR-2026-0102',
        evidenceCount: 1,
        findingsSummary:
          'DEMO MODE (Simulated Record): Lookalike phishing domain sample currently in Appeal Pending state.',
        confirmedBy: 'user-admin-1',
        confirmedByName: 'Sarah Lindqvist (Demo Admin)',
        status: 'appeal_pending',
        appealReason:
          'Demo appeal: Domain registrant claims syndication authorization (pending admin review).',
        appealSubmittedAt: '2026-11-21T16:00:00Z',
        appealResolutionNotes: null,
        confirmedAt: '2026-11-20T09:00:00Z',
        updatedAt: '2026-11-21T16:00:00Z',
      },
    ],
    auditLogs: [
      {
        id: 'aud-1',
        actorId: 'user-company-1',
        actorName: 'Meridian Talent Compliance (Demo)',
        actorRole: 'company',
        action: 'DEMO_OFFER_VERIFIED',
        resourceType: 'offer',
        resourceId: 'offer-1',
        details: 'Simulated confirmation of sample offer OFR-MCS-2026-419.',
        createdAt: '2026-10-13T11:20:00Z',
      },
      {
        id: 'aud-2',
        actorId: 'user-candidate-1',
        actorName: 'Elena Vance (Demo Candidate)',
        actorRole: 'candidate',
        action: 'CONSENT_GRANTED',
        resourceType: 'sharing_consent',
        resourceId: 'consent-1',
        details: 'Granted compensation viewing permission for OFR-MCS-2026-419 to Marcus Chen.',
        createdAt: '2026-10-14T10:00:00Z',
      },
      {
        id: 'aud-3',
        actorId: 'user-hr-1',
        actorName: 'Marcus Chen (Demo HR)',
        actorRole: 'hr',
        action: 'COMPENSATION_ACCESSED',
        resourceType: 'compensation_record',
        resourceId: 'comp-rec-1',
        details: 'Accessed consented compensation breakdown under consent-1.',
        createdAt: '2026-10-14T14:22:00Z',
      },
      {
        id: 'aud-4',
        actorId: 'user-candidate-1',
        actorName: 'Elena Vance (Demo Candidate)',
        actorRole: 'candidate',
        action: 'CONSENT_REVOKED',
        resourceType: 'sharing_consent',
        resourceId: 'consent-2',
        details: 'Revoked compensation viewing access previously granted to Priya Nair.',
        createdAt: '2026-11-18T16:40:00Z',
      },
      {
        id: 'aud-5',
        actorId: 'user-admin-1',
        actorName: 'Sarah Lindqvist (Demo Admin)',
        actorRole: 'admin',
        action: 'DEMO_BLACKLIST_CONFIRMED',
        resourceType: 'blacklist_record',
        resourceId: 'bl-1',
        details: 'Confirmed demo blacklist entry for Vanguard Global Staffing Solutions.',
        createdAt: '2026-11-18T10:35:00Z',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        userId: 'user-candidate-1',
        title: 'Demo Offer OFR-MCS-2026-419 Marked Verified (Simulated)',
        message: 'Sample Meridian Cloud Systems review completed in Demo Mode.',
        category: 'verification',
        isRead: false,
        createdAt: '2026-10-13T11:20:00Z',
      },
      {
        id: 'notif-2',
        userId: 'user-candidate-1',
        title: 'Demo Flagged Offer Alert',
        message: 'Sample offer OFR-VGS-991 was flagged by simulated screening.',
        category: 'fraud',
        isRead: false,
        createdAt: '2026-11-17T13:46:00Z',
      },
      {
        id: 'notif-3',
        userId: 'user-hr-1',
        title: 'Compensation Access Granted',
        message: 'Elena Vance granted you demo consent for OFR-MCS-2026-419.',
        category: 'consent',
        isRead: false,
        createdAt: '2026-10-14T10:01:00Z',
      },
      {
        id: 'notif-4',
        userId: 'user-company-1',
        title: 'Demo Report Linked to Brand',
        message: 'Sample report FR-2026-0102 (meridian-careers-portal.test) is under review.',
        category: 'fraud',
        isRead: false,
        createdAt: '2026-11-19T11:21:00Z',
      },
      {
        id: 'notif-5',
        userId: 'user-admin-1',
        title: 'Pending Demo Approvals',
        message: 'Apex FinTech Group sample filing and 1 HR affiliation request await review.',
        category: 'governance',
        isRead: false,
        createdAt: '2026-11-20T10:16:00Z',
      },
    ],
  };
}

export function saveDemoDatabase(db: DemoDatabase) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // If large Data URL exceeds localStorage quota, strip oversized embedded previews > 250KB
    // while keeping them in memoryPreviewCache for the active session.
    const slimmed: DemoDatabase = {
      ...db,
      offers: db.offers.map((o) => {
        if (o.filePreviewUrl && o.filePreviewUrl.length > 250_000) {
          memoryPreviewCache.set(o.id, o.filePreviewUrl);
          return { ...o, filePreviewUrl: undefined };
        }
        return o;
      }),
      companyDocs: db.companyDocs.map((d) => {
        if (d.filePreviewUrl && d.filePreviewUrl.length > 250_000) {
          memoryPreviewCache.set(d.id, d.filePreviewUrl);
          return { ...d, filePreviewUrl: undefined };
        }
        return d;
      }),
      fraudReports: db.fraudReports.map((r) => ({
        ...r,
        evidence: r.evidence.map((ev) => {
          if (ev.filePreviewUrl && ev.filePreviewUrl.length > 250_000) {
            memoryPreviewCache.set(ev.id, ev.filePreviewUrl);
            return { ...ev, filePreviewUrl: undefined };
          }
          return ev;
        }),
      })),
    };
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(slimmed));
    } catch {
      // Ignore unrecoverable browser storage errors (e.g., disabled storage in sandboxed mode)
    }
  }
}

export function loadStoredDemoDatabase(): DemoDatabase | null {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    return null;
  }
}

export function makeAuditLog(
  actor: UserProfile | null,
  action: string,
  resourceType: string,
  resourceId: string,
  details: string
): AuditLog {
  return {
    id: uid('aud'),
    actorId: actor ? actor.id : null,
    actorName: actor ? actor.fullName : 'Demo Intake Parser (Simulated)',
    actorRole: actor ? actor.role : 'system',
    action,
    resourceType,
    resourceId,
    details,
    createdAt: new Date().toISOString(),
  };
}

export function makeNotification(
  userId: string,
  title: string,
  message: string,
  category: AppNotification['category']
): AppNotification {
  return {
    id: uid('notif'),
    userId,
    title,
    message,
    category,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
}

export function canUserAccessOffer(
  user: UserProfile,
  offer: Offer,
  db: DemoDatabase
): boolean {
  if (user.role === 'admin') return true;
  if (offer.candidateId === user.id) return true;
  if (user.role === 'company' && user.companyId && offer.companyId === user.companyId) {
    return true;
  }
  if (user.role === 'hr') {
    return (
      user.hrVerificationStatus === 'verified' &&
      db.consents.some(
        (c) =>
          c.offerId === offer.id &&
          c.hrProfileId === user.id &&
          c.status === 'active' &&
          (!c.expiresAt || Date.parse(c.expiresAt) > Date.now())
      )
    );
  }
  return false;
}

export function canUserAccessCompensation(
  user: UserProfile,
  comp: CompensationRecord,
  db: DemoDatabase
): boolean {
  if (user.role === 'candidate') {
    return comp.candidateId === user.id;
  }
  if (user.role === 'hr' && user.hrVerificationStatus === 'verified') {
    return db.consents.some(
      (c) =>
        c.compensationId === comp.id &&
        c.hrProfileId === user.id &&
        c.status === 'active' &&
        (!c.expiresAt || Date.parse(c.expiresAt) > Date.now())
    );
  }
  return false;
}
