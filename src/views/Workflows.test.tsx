import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '@/src/App';
import { buildSamplePdfText } from '@/src/lib/demoEngine';

async function enterAsRole(roleLabel: RegExp) {
  const user = userEvent.setup();
  render(<App />);
  const enterButton = await screen.findByRole('button', { name: roleLabel });
  await user.click(enterButton);
  await waitFor(() => {
    expect(
      screen.getByRole('navigation', { name: /Workspace navigation/i })
    ).toBeInTheDocument();
  });
  return user;
}

describe('TrustHire End-to-End Frontend Workflows (RTL)', () => {
  it('validates offer upload fields, rejects invalid files, and flags duplicate SHA-256 offers', async () => {
    const user = await enterAsRole(/Enter Demo Mode as Candidate/i);

    const sidebarNav = screen.getByRole('navigation', { name: /Workspace navigation/i });
    await user.click(within(sidebarNav).getByRole('button', { name: /Offer Verification/i }));

    // Open Upload modal and submit empty form -> inline validation errors
    await user.click(screen.getByRole('button', { name: /Upload Offer Letter/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Submit Offer/i }));

    expect(
      within(dialog).getByText(/Select a PDF, JPG, or PNG offer document/i)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Employer name must be at least 2 characters/i)
    ).toBeInTheDocument();

    // Test invalid file upload (spoofed PDF bytes)
    const fileInput = within(dialog).getByLabelText(/Offer Letter File/i) as HTMLInputElement;
    const badFile = new File(['not a pdf'], 'payload.pdf', { type: 'application/pdf' });
    await user.upload(fileInput, badFile);
    await user.type(within(dialog).getByLabelText(/Employer Name/i), 'Meridian Cloud Systems');
    await user.type(within(dialog).getByLabelText(/Offer ID \/ Reference Code/i), 'OFR-TEST-777');
    await user.type(within(dialog).getByLabelText(/Role Title/i), 'Staff Engineer');
    await user.click(within(dialog).getByRole('button', { name: /Submit Offer/i }));

    expect(
      await within(dialog).findByText(/File signature does not match a valid PDF, JPG, or PNG/i)
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Cancel/i }));

    // Test SHA-256 duplicate scenario button -> creates flagged duplicate record
    await user.click(screen.getByRole('button', { name: /Test SHA-256 Duplicate/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/Duplicate SHA-256/i).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText(/DEMO MODE · Simulated Result \(Not Real Verification\)/i)).toBeInTheDocument();
  });

  it('supports candidate salary consent granting and immediate revocation with HR isolation', async () => {
    const user = await enterAsRole(/Enter Demo Mode as Candidate/i);

    const sidebarNav = screen.getByRole('navigation', { name: /Workspace navigation/i });
    await user.click(within(sidebarNav).getByRole('button', { name: /Compensation Sharing/i }));

    // 1. Revoke existing active consent immediately
    const initialRevokeBtns = screen.getAllByRole('button', { name: /Revoke Access/i });
    expect(initialRevokeBtns.length).toBeGreaterThanOrEqual(1);
    await user.click(initialRevokeBtns[0]);
    expect(
      await screen.findByText(/Consent revoked immediately\. HR access removed\./i)
    ).toBeInTheDocument();

    // 2. Verify HR no longer sees private salary data once consent is revoked
    const roleGroup = screen.getByRole('group', { name: /Switch demo role/i });
    await user.click(within(roleGroup).getByRole('button', { name: /^hr$/i }));
    await user.click(within(sidebarNav).getByRole('button', { name: /Compensation Sharing/i }));
    expect(
      screen.getByText(/No candidates have granted you active compensation consent right now/i)
    ).toBeInTheDocument();

    // 3. Switch back to Candidate, validate consent form, and grant new consent to verified HR
    await user.click(within(roleGroup).getByRole('button', { name: /^candidate$/i }));
    await user.click(within(sidebarNav).getByRole('button', { name: /Compensation Sharing/i }));

    await user.click(screen.getByRole('button', { name: /Grant HR Access/i }));
    const dialog = screen.getByRole('dialog');

    const purposeInput = within(dialog).getByLabelText(/Sharing Purpose/i);
    await user.clear(purposeInput);
    await user.type(purposeInput, 'abc');
    await user.click(within(dialog).getByRole('button', { name: /^Grant Consent$/i }));
    expect(
      within(dialog).getByText(/Provide a sharing purpose of at least 5 characters/i)
    ).toBeInTheDocument();

    await user.clear(purposeInput);
    await user.type(purposeInput, 'Final offer parity verification');
    await user.click(within(dialog).getByRole('button', { name: /^Grant Consent$/i }));

    expect(
      await screen.findByText(/Final offer parity verification/i)
    ).toBeInTheDocument();

    // 4. Switch to HR and verify consented compensation is now visible again
    await user.click(within(roleGroup).getByRole('button', { name: /^hr$/i }));
    await user.click(within(sidebarNav).getByRole('button', { name: /Compensation Sharing/i }));
    expect(screen.getByText(/\$246,250/)).toBeInTheDocument();
  });

  it('validates and submits a fraud report with PDF evidence', async () => {
    const user = await enterAsRole(/Enter Demo Mode as Candidate/i);

    const sidebarNav = screen.getByRole('navigation', { name: /Workspace navigation/i });
    await user.click(within(sidebarNav).getByRole('button', { name: /Fraud Reports/i }));

    await user.click(screen.getByRole('button', { name: /Submit Fraud Report/i }));
    const dialog = screen.getByRole('dialog');

    // Empty submit triggers validation errors
    await user.click(within(dialog).getByRole('button', { name: /Submit Report/i }));
    expect(
      within(dialog).getByText(/Target entity or recruiter name must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Incident description must be at least 15 characters/i)
    ).toBeInTheDocument();

    // Fill valid report and attach valid PDF evidence
    await user.type(
      within(dialog).getByLabelText(/Target Entity \/ Recruiter Name/i),
      'Apex Spoofed Hiring Desk'
    );
    await user.type(
      within(dialog).getByLabelText(/Suspect Email or Domain/i),
      'spoof@apex-careers-fake.test'
    );
    await user.type(
      within(dialog).getByLabelText(/Incident Description/i),
      'Demanded cryptocurrency payment for background verification equipment deposit.'
    );

    const pdfBytes = new TextEncoder().encode(buildSamplePdfText(['Evidence Screenshot PDF']));
    const pdfFile = new File([pdfBytes], 'evidence.pdf', { type: 'application/pdf' });
    await user.upload(within(dialog).getByLabelText(/Supporting Evidence/i), pdfFile);

    await user.click(within(dialog).getByRole('button', { name: /Submit Report/i }));

    expect(await screen.findByText(/Apex Spoofed Hiring Desk/i)).toBeInTheDocument();
    expect(screen.getByText(/Report FR-2026-/i)).toBeInTheDocument();
  });

  it('executes the blacklist appeal submission and admin overturn workflow', async () => {
    const user = await enterAsRole(/Enter Demo Mode as Candidate/i);

    const sidebarNav = screen.getByRole('navigation', { name: /Workspace navigation/i });
    await user.click(within(sidebarNav).getByRole('button', { name: /Blacklist Registry/i }));

    // Submit appeal on confirmed blacklist entry
    await user.click(screen.getByRole('button', { name: /Submit Appeal/i }));
    const appealDialog = screen.getByRole('dialog');

    await user.type(within(appealDialog).getByLabelText(/Correction Context/i), 'Too short');
    await user.click(within(appealDialog).getByRole('button', { name: /^Submit Appeal$/i }));
    expect(
      within(appealDialog).getByText(/Provide an appeal explanation of at least 15 characters/i)
    ).toBeInTheDocument();

    const reasonInput = within(appealDialog).getByLabelText(/Correction Context/i);
    await user.clear(reasonInput);
    await user.type(
      reasonInput,
      'This simulated entity submitted corrected ownership records for review.'
    );
    await user.click(within(appealDialog).getByRole('button', { name: /^Submit Appeal$/i }));

    expect(
      await screen.findByText(/Appeal submitted for simulated Admin review/i)
    ).toBeInTheDocument();

    // Switch to Admin and overturn the appealed entry
    const roleGroup = screen.getByRole('group', { name: /Switch demo role/i });
    await user.click(within(roleGroup).getByRole('button', { name: /^admin$/i }));
    await user.click(within(sidebarNav).getByRole('button', { name: /Blacklist Registry/i }));

    const resolveButtons = screen.getAllByRole('button', { name: /Resolve Appeal/i });
    await user.click(resolveButtons[0]);

    const adminDialog = screen.getByRole('dialog');
    await user.click(within(adminDialog).getByRole('button', { name: /Overturn & Remove/i }));
    await user.type(
      within(adminDialog).getByLabelText(/Resolution Rationale/i),
      'Verified corrective documentation; overturning simulated blacklist entry.'
    );
    await user.click(within(adminDialog).getByRole('button', { name: /Confirm Ruling/i }));

    expect(await screen.findByText(/Appeal ruling \(overturn\) recorded/i)).toBeInTheDocument();
  });
});
