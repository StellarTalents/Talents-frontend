import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Course } from '@/types';
import { useSearchStore } from '@/lib/hooks/use-search-store';
import { SearchBar } from './SearchBar';

const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));

const courses = [{ id: 'course-1', title: 'React for Beginners', instructor: { name: 'Ari' } }] as unknown as Course[];

describe('SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSearchStore.setState({
      query: '', recentSearches: [], savedSearches: [],
      selectedCategories: [], selectedLevels: [], selectedDurations: [],
      sortBy: 'relevance', minRating: 0, priceRange: { min: 0, max: null },
    });
  });

  it('renders a combobox with the configured placeholder', () => {
    render(<SearchBar placeholder="Find a course" />);
    expect(screen.getByRole('combobox')).toHaveAttribute('placeholder', 'Find a course');
  });

  it('updates the current query as the user types', () => {
    render(<SearchBar />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'typescript' } });
    expect(input).toHaveValue('typescript');
    expect(useSearchStore.getState().query).toBe('typescript');
  });

  it('calls the search callback and navigates when submitted', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'hooks' } });
    fireEvent.submit(screen.getByRole('combobox').closest('form')!);
    expect(onSearch).toHaveBeenCalledWith('hooks');
    expect(mockPush).toHaveBeenCalledWith('/search?q=hooks');
  });

  it('clears the query from the clear button', () => {
    render(<SearchBar />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'react' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(useSearchStore.getState().query).toBe('');
  });

  it('suggests and navigates to matching categories', () => {
    render(<SearchBar />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'photo' } });
    fireEvent.click(screen.getByRole('button', { name: /photography.*category/i }));
    expect(mockPush).toHaveBeenCalledWith('/search?category=Photography');
  });

  it('suggests matching courses and navigates to the course page', () => {
    render(<SearchBar courses={courses} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'react' } });
    fireEvent.click(screen.getByRole('button', { name: /react for beginners/i }));
    expect(mockPush).toHaveBeenCalledWith('/dashboard/courses/course-1');
  });

  it('shows no-result feedback for a query with no suggestions', () => {
    render(<SearchBar />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'not-a-category' } });
    expect(screen.getByText(/no results for/i)).toBeInTheDocument();
  });

  it('shows trending categories when the search input is focused and empty', () => {
    render(<SearchBar />);
    fireEvent.focus(screen.getByRole('combobox'));
    expect(screen.getByText('Trending')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tailoring' })).toBeInTheDocument();
  });
});
