import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HeroSection } from './HeroSection';

vi.mock('next/link', () => ({ default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a> }));
vi.mock('@/components/ui/AnimatedCounter', () => ({ AnimatedCounter: ({ value, suffix }: any) => <span>{value}{suffix}</span> }));

describe('HeroSection', () => {
  it('renders the platform headline, description, and search controls', () => {
    render(<HeroSection />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/learn tailoring, makeup, baking/i);
    expect(screen.getByText(/verified african professionals/i)).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: /what do you want to learn/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
  });

  it('provides the expected navigation actions', () => {
    render(<HeroSection />);
    expect(screen.getByRole('link', { name: /get started free/i })).toHaveAttribute('href', '/signup');
    expect(screen.getByRole('link', { name: /browse courses/i })).toHaveAttribute('href', '/dashboard/courses');
  });

  it('keeps the search button available as the query is entered', () => {
    render(<HeroSection />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'baking' } });
    expect(screen.getByRole('searchbox')).toHaveValue('baking');
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  });

  it('offers category shortcuts', () => {
    render(<HeroSection />);
    expect(screen.getAllByRole('button', { name: /tailoring/i })).toHaveLength(2);
  });
});
