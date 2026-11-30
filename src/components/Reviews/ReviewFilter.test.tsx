import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReviewFilter } from './ReviewFilter';

describe('ReviewFilter', () => {
  const baseProps = { sortBy: 'most_recent' as const, onSortChange: vi.fn() };

  it('renders review count and sorting controls', () => {
    render(<ReviewFilter {...baseProps} totalReviews={12} />);
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Review sort options' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Sort reviews' })).toBeInTheDocument();
  });

  it('selects a sort option', () => {
    const onSortChange = vi.fn();
    render(<ReviewFilter sortBy="most_recent" onSortChange={onSortChange} />);
    fireEvent.click(screen.getByRole('button', { name: /most helpful/i }));
    expect(onSortChange).toHaveBeenCalledWith('most_helpful');
  });

  it('clears an active star filter', () => {
    const onStarFilterChange = vi.fn();
    render(<ReviewFilter {...baseProps} starFilter={5} onStarFilterChange={onStarFilterChange} />);
    fireEvent.click(screen.getByRole('button', { name: /clear 5-star filter/i }));
    expect(onStarFilterChange).toHaveBeenCalledWith(null);
  });

  it('opens the mobile sort list', () => {
    render(<ReviewFilter {...baseProps} />);
    fireEvent.click(screen.getByRole('button', { name: /sort reviews by: most recent/i }));
    expect(screen.getByRole('listbox', { name: 'Sort options' })).toBeInTheDocument();
  });
});
