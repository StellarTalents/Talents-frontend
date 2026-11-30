import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RatingSummary } from './RatingSummary';

const distribution = [
  { stars: 5, count: 8 },
  { stars: 4, count: 3 },
  { stars: 3, count: 1 },
  { stars: 2, count: 0 },
  { stars: 1, count: 0 },
];

describe('RatingSummary', () => {
  it('renders the average rating, total count, and distribution', () => {
    render(<RatingSummary averageRating={4.5} totalReviews={12} distribution={distribution} />);
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('12 reviews')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Rating distribution' })).toBeInTheDocument();
  });

  it('shows the empty message when there are no reviews', () => {
    render(<RatingSummary averageRating={0} totalReviews={0} distribution={[]} />);
    expect(screen.getByText(/no reviews yet/i)).toBeInTheDocument();
  });

  it('renders a one decimal place average', () => {
    render(<RatingSummary averageRating={3.666} totalReviews={3} distribution={distribution} />);
    expect(screen.getByText('3.7')).toBeInTheDocument();
  });

  it('calls the star filter callback when a rating row is selected', () => {
    const onStarFilter = vi.fn();
    render(<RatingSummary averageRating={4} totalReviews={3} distribution={distribution} onStarFilter={onStarFilter} />);
    fireEvent.click(screen.getByRole('listitem', { name: /5 stars/i }));
    expect(onStarFilter).toHaveBeenCalledWith(5);
  });
});
