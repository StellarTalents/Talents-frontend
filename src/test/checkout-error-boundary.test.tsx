import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutErrorBoundary } from '@/components/cart/CheckoutErrorBoundary';

function CrashingCheckout({ crash }: { crash: boolean }) {
  if (crash) throw new Error('payment provider unavailable');
  return <p>Checkout step 1</p>;
}

function CheckoutHarness() {
  const [crash, setCrash] = useState(true);
  return (
    <CheckoutErrorBoundary onReset={() => setCrash(false)}>
      <CrashingCheckout crash={crash} />
    </CheckoutErrorBoundary>
  );
}

describe('CheckoutErrorBoundary', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows recovery actions and restarts checkout after the retry delay', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<CheckoutHarness />);

    expect(screen.getByRole('alert')).toHaveTextContent('Your cart is safe');
    expect(screen.getByRole('link', { name: /contact support/i })).toHaveAttribute(
      'href',
      '/help',
    );

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(screen.getByRole('button', { name: 'Retrying in 1s' })).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(screen.getByText('Checkout step 1')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
