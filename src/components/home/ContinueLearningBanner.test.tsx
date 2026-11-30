import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ContinueLearningBanner from './ContinueLearningBanner';

const mocks = vi.hoisted(() => ({
  auth: { isConnected: true },
  enrollments: null as any,
  recentlyViewed: [] as any[],
}));

vi.mock('@/lib/hooks/use-auth-store', () => ({
  useAuthStore: (selector: (state: typeof mocks.auth) => unknown) => selector(mocks.auth),
}));
vi.mock('@/lib/hooks/use-enrollments', () => ({
  useMyEnrollments: () => ({ data: mocks.enrollments }),
}));
vi.mock('@/lib/recently-viewed', () => ({
  getRecentlyViewed: () => mocks.recentlyViewed,
}));

describe('ContinueLearningBanner', () => {
  beforeEach(() => {
    mocks.auth.isConnected = true;
    mocks.enrollments = {
      data: [{
        courseId: 'course-1',
        progressPercent: 25,
        course: { id: 'course-1', title: 'Intro to Testing', thumbnailUrl: '/course.jpg' },
      }],
    };
    mocks.recentlyViewed = [{ courseId: 'course-1' }];
  });

  it('renders the most recently viewed course that is in progress', async () => {
    render(<ContinueLearningBanner />);
    expect(await screen.findByText('Intro to Testing')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/courses/course-1');
    expect(screen.getByText('25%')).toBeInTheDocument();
  });

  it('renders nothing for a disconnected learner', () => {
    mocks.auth.isConnected = false;
    const { container } = render(<ContinueLearningBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without a recently viewed in-progress course', async () => {
    mocks.recentlyViewed = [];
    const { container } = render(<ContinueLearningBanner />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it('allows the learner to dismiss the banner', async () => {
    render(<ContinueLearningBanner />);
    expect(await screen.findByText('Intro to Testing')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /dismiss continue learning banner/i }));
    await waitFor(() => expect(screen.queryByText('Intro to Testing')).not.toBeInTheDocument());
  });
});
