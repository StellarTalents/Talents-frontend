import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StripeProvider } from './StripeProvider';

const stripeMocks = vi.hoisted(() => {
  const stripePromise = Promise.resolve({ id: 'stripe-instance' });
  const getStripe = vi.fn(() => stripePromise);
  return { getStripe, stripePromise };
});

vi.mock('@/lib/stripe/client', () => ({ getStripe: stripeMocks.getStripe }));
vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children, stripe }: { children: React.ReactNode; stripe: unknown }) => (
    <div data-testid="stripe-elements" data-has-stripe={Boolean(stripe)}>{children}</div>
  ),
}));

describe('StripeProvider', () => {
  it('renders children inside Stripe Elements using the configured Stripe instance', () => {
    render(<StripeProvider><div>Checkout content</div></StripeProvider>);
    expect(screen.getByTestId('stripe-elements')).toHaveAttribute('data-has-stripe', 'true');
    expect(screen.getByText('Checkout content')).toBeInTheDocument();
  });
});
