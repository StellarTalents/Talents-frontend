import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyResults } from './EmptyResults';

const defaultProps = {
  query: '',
  suggestionDictionary: ['react', 'photography'],
  suggestedCategories: [],
  hasActiveFilters: false,
  onSuggestionSelect: vi.fn(),
  onClearFilters: vi.fn(),
};

describe('EmptyResults', () => {
  it('explains that no courses match the current filters', () => {
    render(<EmptyResults {...defaultProps} />);
    expect(screen.getByRole('heading', { name: 'No courses found' })).toBeInTheDocument();
    expect(screen.getByText('No courses match your current filters.')).toBeInTheDocument();
  });

  it('includes the submitted query in the empty state', () => {
    render(<EmptyResults {...defaultProps} query="unknown topic" />);
    expect(screen.getByText(/unknown topic/)).toBeInTheDocument();
  });

  it('offers a spelling suggestion when a close search term exists', () => {
    render(<EmptyResults {...defaultProps} query="recat" />);
    expect(screen.getByRole('button', { name: 'react' })).toBeInTheDocument();
  });

  it('offers popular category links when provided', () => {
    render(<EmptyResults {...defaultProps} suggestedCategories={['Photography']} />);
    expect(screen.getByRole('link', { name: 'Photography' })).toHaveAttribute(
      'href',
      '/search?category=Photography',
    );
  });

  it('clears active filters when requested', () => {
    const onClearFilters = vi.fn();
    render(<EmptyResults {...defaultProps} hasActiveFilters onClearFilters={onClearFilters} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(onClearFilters).toHaveBeenCalledOnce();
  });
});
