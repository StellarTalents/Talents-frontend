import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CookieConsentBanner } from './CookieConsentBanner';
import { ToastProvider } from './ToastProvider';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const STORAGE_KEY = 'stellartalents-cookie-consent';
const renderBanner = () => render(<ToastProvider><CookieConsentBanner /></ToastProvider>);

describe('CookieConsentBanner', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows the consent message and available choices when consent is missing', async () => {
    renderBanner();

    expect(await screen.findByText(/we use cookies to improve your experience/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('button', { name: 'Accept All' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject Non-Essential' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage Preferences' })).toBeInTheDocument();
  });

  it('stays hidden when a consent record already exists', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      acceptedAt: Date.now(),
      preferences: { necessary: true, analytics: false, marketing: false },
      version: 'v1',
    }));
    renderBanner();

    await waitFor(() => expect(screen.queryByText(/we use cookies to improve your experience/i)).not.toBeInTheDocument());
  });

  it('stores all preferences when the customer accepts', async () => {
    renderBanner();
    fireEvent.click(await screen.findByRole('button', { name: 'Accept All' }));

    await waitFor(() => expect(screen.queryByText(/we use cookies to improve your experience/i)).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).preferences).toEqual({
      necessary: true,
      analytics: true,
      marketing: true,
    });
  });

  it('keeps only necessary cookies when the customer rejects optional cookies', async () => {
    renderBanner();
    fireEvent.click(await screen.findByRole('button', { name: 'Reject Non-Essential' }));

    await waitFor(() => expect(screen.queryByText(/we use cookies to improve your experience/i)).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).preferences).toEqual({
      necessary: true,
      analytics: false,
      marketing: false,
    });
  });

  it('saves preferences chosen in the management dialog', async () => {
    renderBanner();
    fireEvent.click(await screen.findByRole('button', { name: 'Manage Preferences' }));
    expect(screen.getByRole('dialog', { name: 'Manage your consent preferences' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /analytics/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Preferences' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).preferences).toEqual({
      necessary: true,
      analytics: true,
      marketing: false,
    });
  });
});
