import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PricingTiers } from './PricingTiers';

// Mock the lib/utils module following the established pattern in CourseCard.test.tsx
vi.mock('@/lib/utils', () => ({
  cn: (...args: string[]) => args.filter(Boolean).join(' '),
}));

describe('PricingTiers', () => {
  describe('Populated state', () => {
    it('renders the three published tiers and their details', () => {
      render(<PricingTiers />);
      expect(screen.getByRole('heading', { name: 'Starter Team' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Growth Plan' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Enterprise' })).toBeInTheDocument();
      expect(screen.getByText('Up to 10 employees')).toBeInTheDocument();
    });

    it('renders all pricing tier cards', () => {
      render(<PricingTiers />);
      expect(screen.getByText('Most Popular')).toBeInTheDocument();
    });

    it('renders a call-to-action button for each tier', () => {
      render(<PricingTiers />);
      expect(screen.getAllByRole('button')).toHaveLength(3);
    });
  });

  describe('User interaction', () => {
    it('invokes the onSelect callback when a tier CTA is clicked', () => {
      const onSelect = vi.fn();
      render(<PricingTiers onSelectTier={onSelect} />);
      const [firstButton] = screen.getAllByRole('button');
      fireEvent.click(firstButton);
      expect(onSelect).toHaveBeenCalledTimes(1);
    });
  });

});
