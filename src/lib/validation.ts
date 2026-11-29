export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OFFER_REF_RE = /^[A-Z0-9-]{3,32}$/i;

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length <= 120 && EMAIL_RE.test(trimmed);
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafePreviewDataUrl(url: string | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith('data:application/pdf;base64,') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,')
  );
}

export function validateOfferUploadFields(fields: {
  file: File | null;
  employerName: string;
  offerReferenceCode: string;
  roleTitle: string;
  issueDate: string;
  startDate: string;
  recruiterEmail: string;
  baseSalary: number;
  variableBonus: number;
  equityValue: number;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (!fields.file) {
    errors.file = 'Select a PDF, JPG, or PNG offer document.';
  }
  if (fields.employerName.trim().length < 2) {
    errors.employerName = 'Employer name must be at least 2 characters.';
  }
  if (!OFFER_REF_RE.test(fields.offerReferenceCode.trim())) {
    errors.offerReferenceCode =
      'Offer reference code must be 3–32 letters, numbers, or hyphens.';
  }
  if (fields.roleTitle.trim().length < 2) {
    errors.roleTitle = 'Role title must be at least 2 characters.';
  }
  if (fields.recruiterEmail.trim() && !isValidEmail(fields.recruiterEmail)) {
    errors.recruiterEmail = 'Enter a valid recruiter email address.';
  }
  if (!fields.issueDate || Number.isNaN(Date.parse(fields.issueDate))) {
    errors.issueDate = 'Provide a valid issue date.';
  }
  if (!fields.startDate || Number.isNaN(Date.parse(fields.startDate))) {
    errors.startDate = 'Provide a valid start date.';
  }
  if (
    !Number.isFinite(fields.baseSalary) ||
    fields.baseSalary < 0 ||
    !Number.isFinite(fields.variableBonus) ||
    fields.variableBonus < 0 ||
    !Number.isFinite(fields.equityValue) ||
    fields.equityValue < 0
  ) {
    errors.compensation = 'Compensation values must be zero or positive numbers.';
  }

  return errors;
}

export function validateFraudReportFields(fields: {
  targetEntityName: string;
  targetEmailOrDomain: string;
  description: string;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (fields.targetEntityName.trim().length < 2) {
    errors.targetEntityName = 'Target entity or recruiter name must be at least 2 characters.';
  }
  if (fields.targetEmailOrDomain.trim().length > 120) {
    errors.targetEmailOrDomain = 'Target email or domain must be 120 characters or fewer.';
  }
  if (fields.description.trim().length < 15) {
    errors.description = 'Incident description must be at least 15 characters.';
  }

  return errors;
}

export function validateBlacklistAppealReason(reason: string): string | null {
  if (reason.trim().length < 15) {
    return 'Provide an appeal explanation of at least 15 characters.';
  }
  if (reason.trim().length > 1000) {
    return 'Appeal explanation must be 1000 characters or fewer.';
  }
  return null;
}

export function validateProfilePatch(patch: {
  fullName: string;
  jobTitle: string;
  linkedinUrl: string;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (patch.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }
  if (patch.jobTitle.trim().length > 80) {
    errors.jobTitle = 'Job title must be 80 characters or fewer.';
  }
  if (patch.linkedinUrl.trim() && !isSafeHttpUrl(patch.linkedinUrl)) {
    errors.linkedinUrl = 'Profile URL must be a valid http:// or https:// link.';
  }

  return errors;
}

export function validateCustomAuthFields(fields: {
  mode: 'signin' | 'register';
  email: string;
  password: string;
  fullName: string;
  role: 'candidate' | 'hr' | 'company';
  companyName: string;
  officialDomain: string;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (!isValidEmail(fields.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (fields.password.length < 4) {
    errors.password = 'Demo passphrase must be at least 4 characters.';
  }
  if (fields.mode === 'register') {
    if (fields.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (
      (fields.role === 'hr' || fields.role === 'company') &&
      fields.companyName.trim().length < 2
    ) {
      errors.companyName = 'Company name must be at least 2 characters.';
    }
    if (fields.role === 'company' && fields.officialDomain.trim().length < 3) {
      errors.officialDomain = 'Provide a demo domain (e.g., example.test).';
    }
  }

  return errors;
}
