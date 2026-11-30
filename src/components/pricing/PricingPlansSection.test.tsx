import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PricingPlansSection } from './PricingPlansSection';

const navigation = vi.hoisted(() => {
  const state = { search: '?billing=annual', replace: vi.fn() };
  return state;
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => new URLSearchParams(navigation.search.replace(/^\?/, '')),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href} {...props}>{children}</a>,
}));

describe('PricingPlansSection', () => {
  beforeEach(() => { navigation.search = '?billing=annual'; vi.clearAllMocks(); });

  it('renders the two plans, their annual prices, and the default heading', () => {
    render(<PricingPlansSection />);
    expect(screen.getByRole('heading', { name: /simple pricing for every learner and instructor/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Free' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pro' })).toBeInTheDocument();
    expect(screen.getByText('$15')).toBeInTheDocument();
    expect(screen.getByText(/save 21% vs\. monthly billing/i)).toBeInTheDocument();
  });

  it('uses the monthly price when the URL selects monthly billing', () => {
    navigation.search = '?billing=monthly';
    render(<PricingPlansSection />);
    expect(screen.getByText('$19')).toBeInTheDocument();
    expect(screen.queryByText(/save 21% vs\. monthly billing/i)).not.toBeInTheDocument();
  });

  it('updates the URL when the billing period changes', () => {
    render(<PricingPlansSection />);
    fireEvent.click(screen.getByRole('button', { name: 'Monthly' }));
    expect(navigation.replace).toHaveBeenCalledWith('?billing=monthly', { scroll: false });
  });

  it('renders included and unavailable plan features', () => {
    render(<PricingPlansSection showFAQ={false} />);
    expect(screen.getByText('Unlimited course access')).toBeInTheDocument();
    expect(screen.getByText('Certificate issuance')).toBeInTheDocument();
  });

  it('links each call to action to signup', () => {
    render(<PricingPlansSection showFAQ={false} />);
    expect(screen.getAllByRole('link', { name: /enroll free|get started/i })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: /enroll free|get started/i }).every((link) => link.getAttribute('href') === '/signup')).toBe(true);
  });

  it('renders the pricing FAQs when enabled', () => {
    render(<PricingPlansSection />);
    expect(screen.getByText('Frequently asked questions')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search FAQs' })).toBeInTheDocument();
  });
});
