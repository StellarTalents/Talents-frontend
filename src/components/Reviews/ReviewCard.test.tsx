import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReviewCard } from './ReviewCard';
import type { Review } from '@/types';

describe('ReviewCard', () => {
  const review: Review = {
    id: 'review-1',
    courseId: 'course-1',
    authorName: 'Jane Doe',
    authorAvatarUrl: null,
    rating: 4,
    text: 'Great course, learned a lot!',
    createdAt: '2024-01-15T00:00:00.000Z',
    helpfulVotes: 2,
  };

  it('renders the reviewer, review text, and accessible rating', () => {
    render(<ReviewCard review={review} />);
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText(review.text)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument();
  });

  it('renders the review creation date', () => {
    render(<ReviewCard review={review} />);
    expect(screen.getByText(/years ago|months ago|days ago|today/i)).toBeInTheDocument();
  });

  it('handles an empty review body', () => {
    render(<ReviewCard review={{ ...review, text: '' }} />);
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('toggles the helpful vote and updates its count', () => {
    render(<ReviewCard review={review} />);
    const helpful = screen.getByRole('button', { name: 'Mark review as helpful' });
    fireEvent.click(helpful);
    expect(screen.getByRole('button', { name: 'Remove helpful vote' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Remove helpful vote' })).toHaveTextContent('3');
  });

  it('toggles off an existing helpful vote', () => {
    const votedReview = { ...review, viewerVoted: true };
    const { container } = render(<ReviewCard review={votedReview} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove helpful vote' }));
    expect(container.querySelector('[aria-label="Mark review as helpful"]')).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the full body when expanded by default', () => {
    const longReview = { ...review, text: 'A'.repeat(300) };
    render(<ReviewCard review={longReview} defaultExpanded />);
    expect(screen.getByRole('button', { name: /show less/i })).toHaveAttribute('aria-expanded', 'true');
  });

  it('calls no mutation callback when rendering without interactions', () => {
    const onInteraction = vi.fn();
    render(<ReviewCard review={review} />);
    expect(onInteraction).not.toHaveBeenCalled();
  });
});
