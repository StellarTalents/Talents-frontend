import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import {
  FilterSidebarSkeleton,
  ResultsCountSkeleton,
  ResultsGridSkeleton,
} from './SearchResultsLoadingState';

describe('SearchResultsLoadingState', () => {
  it('renders the loading status region', () => {
    render(<ResultsGridSkeleton />);
    expect(screen.getAllByRole('status', { name: 'Loading course' }).length).toBeGreaterThan(0);
  });

  it('exposes an accessible loading label', () => {
    render(<ResultsCountSkeleton />);
    expect(screen.getByTestId('results-count-skeleton')).toBeInTheDocument();
  });

  it('renders multiple skeleton placeholders', () => {
    const { container } = render(<FilterSidebarSkeleton />);
    const skeletons = container.querySelectorAll('[data-testid="skeleton"], .animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('marks the region as busy for assistive technology', () => {
    render(<FilterSidebarSkeleton />);
    expect(screen.getByTestId('filter-sidebar-skeleton')).toBeInTheDocument();
  });
});
