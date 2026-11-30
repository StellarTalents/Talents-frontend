import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PaymentMethod } from '@stripe/stripe-js';
import { WalletPaymentButton } from './WalletPaymentButton';

const stripeState = vi.hoisted(() => ({
  stripe: null as any,
  request: null as any,
  availability: null as any,
  handlers: {} as Record<string, (event?: any) => unknown>,
}));

vi.mock('@stripe/react-stripe-js', () => ({
  useStripe: () => stripeState.stripe,
  PaymentRequestButtonElement: ({ onClick }: { onClick: (event: any) => void }) => (
    <button type="button" onClick={(event) => onClick({ preventDefault: () => event.preventDefault() })}>
      Pay with wallet
    </button>
  ),
}));

describe('WalletPaymentButton', () => {
  const confirmPayment = vi.fn<(...args: any[]) => Promise<void>>();
  const onSuccess = vi.fn();
  const onError = vi.fn();
  const onSheetOpenChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    stripeState.handlers = {};
    stripeState.availability = { applePay: true };
    stripeState.request = {
      canMakePayment: vi.fn(async () => stripeState.availability),
      on: vi.fn((event: string, handler: (event?: any) => unknown) => { stripeState.handlers[event] = handler; }),
      off: vi.fn(),
      update: vi.fn(),
    };
    stripeState.stripe = { paymentRequest: vi.fn(() => stripeState.request) };
    confirmPayment.mockResolvedValue(undefined);
  });

  const renderButton = (props: Partial<React.ComponentProps<typeof WalletPaymentButton>> = {}) =>
    render(
      <WalletPaymentButton
        amount={24.5}
        confirmPayment={confirmPayment}
        onSuccess={onSuccess}
        onError={onError}
        onSheetOpenChange={onSheetOpenChange}
        {...props}
      />,
    );

  it('creates the Stripe request and shows the button when Apple Pay is available', async () => {
    renderButton();

    expect(await screen.findByTestId('wallet-payment')).toBeInTheDocument();
    expect(stripeState.stripe.paymentRequest).toHaveBeenCalledWith(expect.objectContaining({
      country: 'US',
      currency: 'usd',
      total: { label: 'StellarTalents courses', amount: 2450 },
    }));
    expect(screen.getByRole('button', { name: 'Pay with wallet' })).toBeInTheDocument();
  });

  it('renders nothing when the device has no supported wallet', async () => {
    stripeState.availability = null;
    const { container } = renderButton();
    await act(async () => { await Promise.resolve(); });

    expect(container).toBeEmptyDOMElement();
  });

  it('opens the wallet sheet and reports a successful payment', async () => {
    renderButton();
    await screen.findByTestId('wallet-payment');
    fireEvent.click(screen.getByRole('button', { name: 'Pay with wallet' }));
    expect(screen.getByRole('status')).toHaveTextContent(/waiting for apple pay/i);
    expect(onSheetOpenChange).toHaveBeenCalledWith(true);

    const paymentMethod = { id: 'pm_test' } as PaymentMethod;
    const event = { paymentMethod, complete: vi.fn() };
    await act(async () => { await stripeState.handlers.paymentmethod(event); });

    expect(confirmPayment).toHaveBeenCalledWith(paymentMethod);
    expect(event.complete).toHaveBeenCalledWith('success');
    expect(onSuccess).toHaveBeenCalledWith(paymentMethod);
    expect(onSheetOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('reports a failed payment and lets the customer retry', async () => {
    const failure = new Error('Payment declined');
    confirmPayment.mockRejectedValueOnce(failure);
    renderButton();
    await screen.findByTestId('wallet-payment');

    const event = { paymentMethod: { id: 'pm_test' }, complete: vi.fn() };
    await act(async () => { await stripeState.handlers.paymentmethod(event); });

    expect(event.complete).toHaveBeenCalledWith('fail');
    expect(onError).toHaveBeenCalledWith(failure);
    expect(screen.getByRole('alert')).toHaveTextContent(/payment could not be completed/i);
    fireEvent.click(screen.getByRole('button', { name: /try payment again/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not open the payment sheet while disabled and updates the amount', async () => {
    const { rerender } = renderButton({ disabled: true });
    await screen.findByTestId('wallet-payment');
    rerender(
      <WalletPaymentButton
        amount={30}
        disabled
        confirmPayment={confirmPayment}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    expect(stripeState.request.update).toHaveBeenCalledWith({ total: { label: 'StellarTalents courses', amount: 3000 } });
    fireEvent.click(screen.getByRole('button', { name: 'Pay with wallet' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
