import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { TwoFactorSetup } from './TwoFactorSetup';

const apiMocks = vi.hoisted(() => ({
  setupInitiate: vi.fn(),
  setupVerify: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  twoFactorApi: {
    setupInitiate: apiMocks.setupInitiate,
    setupVerify: apiMocks.setupVerify,
  },
}));

const renderSetup = () => render(<ToastProvider><TwoFactorSetup /></ToastProvider>);
const startLabel = 'Enable Two-Factor Authentication';

describe('TwoFactorSetup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.setupInitiate.mockResolvedValue({ qrCode: 'data:image/png;base64,qr', backupCodes: ['A1', 'B2'] });
    apiMocks.setupVerify.mockResolvedValue({ backupCodes: ['A1', 'B2'] });
  });

  it('renders the initial setup instructions and action', () => {
    renderSetup();
    expect(screen.getByText(/add an extra layer of security/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: startLabel })).toBeEnabled();
  });

  it('shows the QR code and verification form after starting setup', async () => {
    renderSetup();
    fireEvent.click(screen.getByRole('button', { name: startLabel }));

    expect(await screen.findByAltText('2FA QR Code')).toHaveAttribute('src', 'data:image/png;base64,qr');
    expect(screen.getByPlaceholderText('000000')).toBeInTheDocument();
    expect(apiMocks.setupInitiate).toHaveBeenCalledOnce();
  });

  it('validates and submits a six-digit code, then displays backup codes', async () => {
    renderSetup();
    fireEvent.click(screen.getByRole('button', { name: startLabel }));
    const input = await screen.findByPlaceholderText('000000');
    fireEvent.change(input, { target: { value: '12a4567' } });
    expect(input).toHaveValue('124567');
    fireEvent.click(screen.getByRole('button', { name: 'Verify and Enable' }));

    expect(await screen.findAllByText('Two-Factor Authentication Enabled')).toHaveLength(2);
    expect(apiMocks.setupVerify).toHaveBeenCalledWith('124567');
    fireEvent.click(screen.getByRole('button', { name: 'Show codes' }));
    expect(screen.getByText('A1')).toBeInTheDocument();
  });

  it('shows the recovery screen and toast when setup cannot start', async () => {
    apiMocks.setupInitiate.mockRejectedValueOnce({ response: { data: { message: 'Network error' } } });
    renderSetup();
    fireEvent.click(screen.getByRole('button', { name: startLabel }));

    expect(await screen.findByText('Setup Failed')).toBeInTheDocument();
    expect(await screen.findByText('Network error')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try Again' })).toBeInTheDocument();
  });

  it('disables the setup button and shows a progress label while the request is pending', async () => {
    let resolve: (value: unknown) => void = () => {};
    apiMocks.setupInitiate.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    renderSetup();
    fireEvent.click(screen.getByRole('button', { name: startLabel }));
    expect(screen.getByRole('button', { name: /setting up/i })).toBeDisabled();

    resolve({ qrCode: 'data:image/png;base64,qr', backupCodes: [] });
    await waitFor(() => expect(screen.getByAltText('2FA QR Code')).toBeInTheDocument());
  });
});
