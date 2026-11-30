import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Course } from '@/types';
import { DEFAULT_PRICE_RANGE, useSearchStore } from '@/lib/hooks/use-search-store';
import { FilterPanel } from './FilterPanel';

const courses = [
  { id: 'c1', title: 'React Basics', category: 'Development', level: 'BEGINNER', totalDuration: 120, price: 5000 },
  { id: 'c2', title: 'Design Systems', category: 'Design', level: 'INTERMEDIATE', totalDuration: 240, price: 0 },
  { id: 'c3', title: 'Advanced React', category: 'Development', level: 'ADVANCED', totalDuration: 720, price: 12000 },
] as unknown as Course[];

describe('FilterPanel', () => {
  beforeEach(() => {
    useSearchStore.setState({
      sortBy: 'relevance', selectedCategories: [], selectedLevels: [], selectedDurations: [],
      priceRange: DEFAULT_PRICE_RANGE, minRating: 0,
    });
  });

  it('renders sort, category, level, price, rating, and duration filters', () => {
    render(<FilterPanel courses={courses} />);
    expect(screen.getByText('Sort By')).toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Development')).toBeInTheDocument();
    expect(screen.getByText('Design')).toBeInTheDocument();
    expect(screen.getByText('Level')).toBeInTheDocument();
    expect(screen.getByText('Price')).toBeInTheDocument();
    expect(screen.getByText('Rating')).toBeInTheDocument();
    expect(screen.getByText('Duration')).toBeInTheDocument();
  });

  it('updates category and level selections in the search store', () => {
    render(<FilterPanel courses={courses} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /development/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /beginner/i }));
    expect(useSearchStore.getState().selectedCategories).toEqual(['Development']);
    expect(useSearchStore.getState().selectedLevels).toEqual(['BEGINNER']);
  });

  it('updates sorting, price, rating, and duration selections', () => {
    render(<FilterPanel courses={courses} />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort results' }), { target: { value: 'rating' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Free' }));
    fireEvent.click(screen.getByRole('radio', { name: /4.5 & up/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /short \(under 3h\)/i }));

    expect(useSearchStore.getState().sortBy).toBe('rating');
    expect(useSearchStore.getState().priceRange).toEqual({ min: 0, max: 0 });
    expect(useSearchStore.getState().minRating).toBe(4.5);
    expect(useSearchStore.getState().selectedDurations).toEqual(['short']);
  });

  it('can hide the sort control', () => {
    render(<FilterPanel courses={courses} showSort={false} />);
    expect(screen.queryByRole('combobox', { name: 'Sort results' })).not.toBeInTheDocument();
    expect(screen.getByText('Category')).toBeInTheDocument();
  });

  it('renders all filter groups for an empty course list', () => {
    render(<FilterPanel courses={[]} />);
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Level')).toBeInTheDocument();
  });
});
