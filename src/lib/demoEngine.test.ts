import { describe, expect, it } from 'vitest';
import {
  buildSamplePdfText,
  canUserAccessCompensation,
  canUserAccessOffer,
  computeSha256Hex,
  createInitialDemoDatabase,
  MAX_UPLOAD_BYTES,
  runDemoConsistencyChecks,
  validateClientFile,
} from '@/src/lib/demoEngine';
import {
  isSafeHttpUrl,
  isSafePreviewDataUrl,
  validateBlacklistAppealReason,
  validateCustomAuthFields,
  validateFraudReportFields,
  validateOfferUploadFields,
} from '@/src/lib/validation';

describe('Web Crypto SHA-256 & Duplicate Detection', () => {
  it('computes deterministic SHA-256 hex digests for identical content', async () => {
    const pdf = buildSamplePdfText(['TrustHire Unit Test Offer', 'Ref: OFR-TEST-1']);
    const blobA = new Blob([pdf], { type: 'application/pdf' });
    const blobB = new Blob([pdf], { type: 'application/pdf' });
    const blobDifferent = new Blob([`${pdf}\n%diff`], { type: 'application/pdf' });

    const hashA = await computeSha256Hex(blobA);
    const hashB = await computeSha256Hex(blobB);
    const hashDiff = await computeSha256Hex(blobDifferent);

    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(hashA).toBe(hashB);
    expect(hashDiff).not.toBe(hashA);
  });

  it('flags an uploaded offer as duplicate when its SHA-256 matches an existing offer', async () => {
    const db = await createInitialDemoDatabase();
    const existing = db.offers[0];

    const duplicateResult = runDemoConsistencyChecks({
      sha256: existing.fileSha256,
      employerName: existing.declaredEmployer,
      offerReferenceCode: 'OFR-MCS-2026-DUP',
      recruiterEmail: existing.recruiterEmail,
      issueDate: '2026-11-01',
      startDate: '2026-12-01',
      existingOffers: db.offers,
      companies: db.companies,
      blacklistedIdentifiers: [],
    });

    expect(duplicateResult.isDuplicate).toBe(true);
    expect(duplicateResult.duplicateOfOfferId).toBe(existing.id);
    expect(duplicateResult.recommendedStatus).toBe('flagged');
    const dupFlag = duplicateResult.checks.find((c) => c.code === 'SHA256_DUPLICATE');
    expect(dupFlag?.passed).toBe(false);
    expect(dupFlag?.severity).toBe('critical');

    const uniqueResult = runDemoConsistencyChecks({
      sha256: 'a'.repeat(64),
      employerName: 'Meridian Cloud Systems',
      offerReferenceCode: 'OFR-MCS-2026-999',
      recruiterEmail: 'talent@meridiancloud.test',
      issueDate: '2026-11-01',
      startDate: '2026-12-01',
      existingOffers: db.offers,
      companies: db.companies,
      blacklistedIdentifiers: [],
    });

    expect(uniqueResult.isDuplicate).toBe(false);
    expect(uniqueResult.duplicateOfOfferId).toBeNull();
    expect(uniqueResult.recommendedStatus).toBe('pending');
  });
});

describe('File Upload Security & Form Validation', () => {
  it('accepts valid PDF, PNG, and JPEG files with matching magic bytes', async () => {
    const pdfBytes = new TextEncoder().encode(buildSamplePdfText(['Valid Offer PDF']));
    const pdfFile = new File([pdfBytes], 'offer.pdf', { type: 'application/pdf' });
    const pdfValidated = await validateClientFile(pdfFile);
    expect(pdfValidated.mimeType).toBe('application/pdf');
    expect(pdfValidated.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(isSafePreviewDataUrl(pdfValidated.previewDataUrl)).toBe(true);

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const pngFile = new File([pngBytes], 'offer.png', { type: 'image/png' });
    const pngValidated = await validateClientFile(pngFile);
    expect(pngValidated.mimeType).toBe('image/png');

    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const jpgFile = new File([jpgBytes], 'offer.jpg', { type: 'image/jpeg' });
    const jpgValidated = await validateClientFile(jpgFile);
    expect(jpgValidated.mimeType).toBe('image/jpeg');
  });

  it('rejects empty files, oversized files, invalid MIME types, mismatched extensions, and spoofed headers', async () => {
    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    await expect(validateClientFile(emptyFile)).rejects.toThrow(/empty/i);

    const oversized = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'big.pdf', {
      type: 'application/pdf',
    });
    await expect(validateClientFile(oversized)).rejects.toThrow(/5 MB/i);

    const textFile = new File(['hello'], 'script.txt', { type: 'text/plain' });
    await expect(validateClientFile(textFile)).rejects.toThrow(/Only PDF, JPG, and PNG/i);

    const svgFile = new File(['<svg></svg>'], 'xss.svg', { type: 'image/svg+xml' });
    await expect(validateClientFile(svgFile)).rejects.toThrow(/Only PDF, JPG, and PNG/i);

    const mismatchFile = new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47])],
      'renamed.pdf',
      { type: 'image/png' }
    );
    await expect(validateClientFile(mismatchFile)).rejects.toThrow(/extension/i);

    const spoofedPdf = new File(
      [new TextEncoder().encode('<html>alert(1)</html>')],
      'spoof.pdf',
      { type: 'application/pdf' }
    );
    await expect(validateClientFile(spoofedPdf)).rejects.toThrow(/signature/i);
  });

  it('validates preview Data URLs and HTTP URLs safely', () => {
    expect(isSafePreviewDataUrl('data:application/pdf;base64,JVBERi0xLjQ=')).toBe(true);
    expect(isSafePreviewDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafePreviewDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isSafePreviewDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafePreviewDataUrl('javascript:alert(1)')).toBe(false);

    expect(isSafeHttpUrl('https://example.test/profile')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('ftp://example.test/file')).toBe(false);
  });

  it('validates offer upload, fraud report, blacklist appeal, and auth forms', () => {
    const offerErrors = validateOfferUploadFields({
      file: null,
      employerName: 'A',
      offerReferenceCode: 'bad code!',
      roleTitle: '',
      issueDate: '',
      startDate: '',
      recruiterEmail: 'not-an-email',
      baseSalary: -100,
      variableBonus: 0,
      equityValue: 0,
    });
    expect(offerErrors.file).toBeTruthy();
    expect(offerErrors.employerName).toBeTruthy();
    expect(offerErrors.offerReferenceCode).toBeTruthy();
    expect(offerErrors.roleTitle).toBeTruthy();
    expect(offerErrors.recruiterEmail).toBeTruthy();
    expect(offerErrors.compensation).toBeTruthy();

    const reportErrors = validateFraudReportFields({
      targetEntityName: 'X',
      targetEmailOrDomain: 'test@example.test',
      description: 'too short',
    });
    expect(reportErrors.targetEntityName).toBeTruthy();
    expect(reportErrors.description).toBeTruthy();

    expect(validateBlacklistAppealReason('short')).toBeTruthy();
    expect(
      validateBlacklistAppealReason('This record was misattributed during simulated intake.')
    ).toBeNull();

    const authErrors = validateCustomAuthFields({
      mode: 'register',
      email: 'bad',
      password: '12',
      fullName: 'A',
      role: 'company',
      companyName: '',
      officialDomain: 'x',
    });
    expect(authErrors.email).toBeTruthy();
    expect(authErrors.password).toBeTruthy();
    expect(authErrors.fullName).toBeTruthy();
    expect(authErrors.companyName).toBeTruthy();
    expect(authErrors.officialDomain).toBeTruthy();
  });
});

describe('Role-Based Access Control & Compensation Privacy Isolation', () => {
  it('isolates private compensation records to owning candidate and consented verified HR only', async () => {
    const db = await createInitialDemoDatabase();
    const candidate = db.accounts.find((p) => p.id === 'user-candidate-1')!;
    const consentedHr = db.accounts.find((p) => p.id === 'user-hr-1')!;
    const revokedHr = db.accounts.find((p) => p.id === 'user-hr-2')!;
    const pendingHr = db.accounts.find((p) => p.id === 'user-hr-3')!;
    const companyUser = db.accounts.find((p) => p.id === 'user-company-1')!;
    const adminUser = db.accounts.find((p) => p.id === 'user-admin-1')!;

    const comp1 = db.compensations.find((c) => c.id === 'comp-rec-1')!;
    const comp2 = db.compensations.find((c) => c.id === 'comp-rec-2')!;

    expect(canUserAccessCompensation(candidate, comp1, db)).toBe(true);
    expect(canUserAccessCompensation(consentedHr, comp1, db)).toBe(true);
    expect(canUserAccessCompensation(consentedHr, comp2, db)).toBe(false);
    expect(canUserAccessCompensation(revokedHr, comp1, db)).toBe(false);
    expect(canUserAccessCompensation(pendingHr, comp1, db)).toBe(false);
    expect(canUserAccessCompensation(companyUser, comp1, db)).toBe(false);
    expect(canUserAccessCompensation(adminUser, comp1, db)).toBe(false);

    // Unverified HR cannot access offers even if a consent existed
    expect(canUserAccessOffer(pendingHr, db.offers[0], db)).toBe(false);
    // Verified HR with active consent can access the consented offer, but not unrelated ones
    expect(canUserAccessOffer(consentedHr, db.offers[0], db)).toBe(true);
    expect(canUserAccessOffer(consentedHr, db.offers[2], db)).toBe(false);
  });
});
