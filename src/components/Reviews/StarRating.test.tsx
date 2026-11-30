import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import StarRatingSelector from './StarRating';

describe('StarRating', () => {
  it('renders an accessible five-star radio group', () => {
    render(<StarRatingSelector />);
    const stars = screen.getAllByRole('radio');
    expect(stars).toHaveLength(5);
    expect(screen.getByRole('radiogroup', { name: /star rating/i })).toBeInTheDocument();
    expect(stars[0]).toHaveAccessibleName('1 star');
    expect(stars[4]).toHaveAccessibleName('5 stars');
  });

  it('selects and clears a rating', () => {
    render(<StarRatingSelector />);
    const fifthStar = screen.getByRole('radio', { name: '5 stars' });
    fireEvent.click(fifthStar);
    expect(fifthStar).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('5.0')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear rating/i }));
    expect(fifthStar).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it.each([
    ['ArrowRight', '1 star', '2 stars'],
    ['ArrowUp', '1 star', '2 stars'],
    ['ArrowLeft', '3 stars', '2 stars'],
    ['ArrowDown', '3 stars', '2 stars'],
  ])('moves the selected rating with %s', (key, start, expected) => {
    render(<StarRatingSelector />);
    const startStar = screen.getByRole('radio', { name: start });
    fireEvent.click(startStar);
    fireEvent.keyDown(startStar, { key });
    expect(screen.getByRole('radio', { name: expected })).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps arrow-key selection within the one-to-five range', () => {
    render(<StarRatingSelector />);
    const fifthStar = screen.getByRole('radio', { name: '5 stars' });
    fireEvent.click(fifthStar);
    fireEvent.keyDown(fifthStar, { key: 'ArrowRight' });
    expect(fifthStar).toHaveAttribute('aria-checked', 'true');

    const firstStar = screen.getByRole('radio', { name: '1 star' });
    fireEvent.click(firstStar);
    fireEvent.keyDown(firstStar, { key: 'ArrowLeft' });
    expect(firstStar).toHaveAttribute('aria-checked', 'true');
  });

  it('offers a filter control for every rating in the breakdown', () => {
    render(<StarRatingSelector />);
    expect(screen.getByText(/rating breakdown/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /filter to \d stars/i })).toHaveLength(5);
  });
});
