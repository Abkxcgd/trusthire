import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '@/src/App';

describe('AuthPortal & Role-Based Navigation', () => {
  it('displays explicit Demo Mode & localStorage disclosures on sign-in screen', async () => {
    render(<App />);

    expect(
      await screen.findByRole('region', { name: /demo mode notice/i })
    ).toHaveTextContent(/localStorage/i);
    expect(
      screen.getByRole('button', { name: /Enter Demo Mode as Candidate/i })
    ).toBeInTheDocument();
  });

  it('validates custom demo account registration inputs with accessible alerts', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('tab', { name: /Custom Demo Account/i }));
    await user.click(screen.getByRole('button', { name: /Create Local Demo Profile/i }));

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Demo passphrase must be at least 4 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
  });

  it('enforces role-based navigation and updates aria-current across views', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Enter as Candidate
    await user.click(
      await screen.findByRole('button', { name: /Enter Demo Mode as Candidate/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Candidate Offer & Privacy Dashboard/i })
      ).toBeInTheDocument();
    });

    const sidebarNav = screen.getByRole('navigation', { name: /Workspace navigation/i });
    expect(
      within(sidebarNav).getByRole('button', { name: /Compensation Sharing/i })
    ).toBeInTheDocument();
    expect(
      within(sidebarNav).queryByRole('button', { name: /Approvals & Orgs/i })
    ).not.toBeInTheDocument();
    expect(
      within(sidebarNav).queryByRole('button', { name: /Company & HR Auth/i })
    ).not.toBeInTheDocument();

    // Navigate to Offer Verification
    const offersBtn = within(sidebarNav).getByRole('button', { name: /Offer Verification/i });
    await user.click(offersBtn);
    expect(offersBtn).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('heading', { name: /Offer Letter Verification \(Demo Mode\)/i })
    ).toBeInTheDocument();

    // Switch role to Company -> Compensation Sharing must be hidden, Company & HR Auth visible
    const roleGroup = screen.getByRole('group', { name: /Switch demo role/i });
    await user.click(within(roleGroup).getByRole('button', { name: /^company$/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Company Offer & Brand Protection Dashboard/i })
      ).toBeInTheDocument();
    });
    expect(
      within(sidebarNav).queryByRole('button', { name: /Compensation Sharing/i })
    ).not.toBeInTheDocument();
    expect(
      within(sidebarNav).getByRole('button', { name: /Company & HR Auth/i })
    ).toBeInTheDocument();

    // Switch role to Admin -> Approvals & Orgs visible
    await user.click(within(roleGroup).getByRole('button', { name: /^admin$/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Admin Fraud Investigation & Governance/i })
      ).toBeInTheDocument();
    });
    expect(
      within(sidebarNav).getByRole('button', { name: /Approvals & Orgs/i })
    ).toBeInTheDocument();

    // Admin cannot view private salary numbers in Compensation Sharing
    await user.click(within(sidebarNav).getByRole('button', { name: /Compensation Sharing/i }));
    expect(
      screen.getByText(/Private salary figures are intentionally withheld from Admin/i)
    ).toBeInTheDocument();
  });
});
