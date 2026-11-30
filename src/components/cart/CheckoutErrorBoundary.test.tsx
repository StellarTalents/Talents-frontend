import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { CheckoutErrorBoundary } from './CheckoutErrorBoundary';

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Checkout exploded');
  }
  return <div>Checkout content</div>;
}

describe('CheckoutErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // React logs caught errors to console.error; silence it for clean test output.
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    consoleErrorSpy.mockRestore();
  });

  it('renders its children when no error occurs', () => {
    render(
      <CheckoutErrorBoundary>
        <ThrowingChild shouldThrow={false} />
      </CheckoutErrorBoundary>
    );

    expect(screen.getByText('Checkout content')).toBeInTheDocument();
  });

  it('renders a fallback when a child throws', () => {
    render(
      <CheckoutErrorBoundary>
        <ThrowingChild shouldThrow={true} />
      </CheckoutErrorBoundary>
    );

    expect(screen.queryByText('Checkout content')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('waits through the retry delay and restores checkout after the reset callback', async () => {
    vi.useFakeTimers();
    function CheckoutHarness() {
      const [shouldThrow, setShouldThrow] = useState(true);
      return (
        <CheckoutErrorBoundary onReset={() => setShouldThrow(false)}>
          <ThrowingChild shouldThrow={shouldThrow} />
        </CheckoutErrorBoundary>
      );
    }

    render(
      <CheckoutHarness />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('button', { name: 'Retrying in 1s' })).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Checkout content')).toBeInTheDocument();
    vi.useRealTimers();
  });
});
