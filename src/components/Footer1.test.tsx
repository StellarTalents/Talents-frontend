import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Footer from './Footer1';

describe('Footer1', () => {
  it('renders the brand, footer landmark, and primary navigation', () => {
    render(<Footer />);
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /stellartalents/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Explore All Courses' })).toHaveAttribute('href', '/courses');
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/legal/privacy');
  });

  it('validates the newsletter email before submitting', async () => {
    render(<Footer />);
    fireEvent.submit(screen.getByPlaceholderText('you@example.com').closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent(/email address is required/i);
  });

  it('confirms a newsletter signup after a successful response', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<Footer />);
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'user@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent("You're in! Thanks for subscribing."));
    vi.restoreAllMocks();
  });
});
