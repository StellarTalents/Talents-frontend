import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QnaFilterBar } from './QnaFilterBar';

describe('QnaFilterBar', () => {
  const props = {
    search: '',
    onSearchChange: vi.fn(),
    sortBy: 'most_recent' as const,
    onSortChange: vi.fn(),
    filterBy: 'all' as const,
    onFilterChange: vi.fn(),
    resultCount: 5,
  };

  it('renders search, filter and sort controls with the result count', () => {
    render(<QnaFilterBar {...props} />);
    expect(screen.getByRole('textbox', { name: 'Search Q&A' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Filter questions' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Sort questions' })).toBeInTheDocument();
    expect(screen.getByText('questions')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('passes search changes to its parent', () => {
    const onSearchChange = vi.fn();
    render(<QnaFilterBar {...props} onSearchChange={onSearchChange} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search Q&A' }), { target: { value: 'hooks' } });
    expect(onSearchChange).toHaveBeenCalledWith('hooks');
  });

  it('passes the selected filter to its parent', () => {
    const onFilterChange = vi.fn();
    render(<QnaFilterBar {...props} onFilterChange={onFilterChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Unanswered' }));
    expect(onFilterChange).toHaveBeenCalledWith('unanswered');
  });

  it('passes the selected sort order to its parent', () => {
    const onSortChange = vi.fn();
    render(<QnaFilterBar {...props} onSortChange={onSortChange} />);
    fireEvent.click(screen.getByRole('button', { name: /most upvoted/i }));
    expect(onSortChange).toHaveBeenCalledWith('most_upvoted');
  });
});
