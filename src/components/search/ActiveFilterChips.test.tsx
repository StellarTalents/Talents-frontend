import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSearchStore } from '@/lib/hooks/use-search-store';
import { ActiveFilterChips } from './ActiveFilterChips';

describe('ActiveFilterChips', () => {
  beforeEach(() => useSearchStore.getState().clearFilters());

  it('renders nothing when there are no active filters', () => {
    const { container } = render(<ActiveFilterChips />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a chip for each selected category and level', () => {
    useSearchStore.getState().toggleCategory('Web Development');
    useSearchStore.getState().toggleLevel('INTERMEDIATE');
    render(<ActiveFilterChips />);
    expect(screen.getByText('Web Development')).toBeInTheDocument();
    expect(screen.getByText('INTERMEDIATE')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
  });

  it('removes a filter when its chip is clicked', () => {
    useSearchStore.getState().toggleCategory('Web Development');
    render(<ActiveFilterChips />);
    fireEvent.click(screen.getByRole('button', { name: /remove filter web development/i }));
    expect(useSearchStore.getState().selectedCategories).toEqual([]);
  });

  it('clears all filters from the clear-all control', () => {
    useSearchStore.getState().toggleCategory('Web Development');
    useSearchStore.getState().toggleLevel('INTERMEDIATE');
    render(<ActiveFilterChips />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(useSearchStore.getState().activeFilterCount()).toBe(0);
  });
});
