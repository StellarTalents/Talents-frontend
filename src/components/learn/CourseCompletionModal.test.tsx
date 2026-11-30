import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CourseCompletionModal from './CourseCompletionModal';

vi.mock('next/link', () => ({ default: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a> }));
vi.mock('@/lib/hooks/use-reduced-motion', () => ({
  useReducedMotion: () => ({ prefersReducedMotion: true, mounted: true }),
}));
vi.mock('@/components/ui/SocialShare', () => ({ SocialShare: () => <div data-testid="social-share" /> }));

describe('CourseCompletionModal', () => {
  const onClose = vi.fn();

  beforeEach(() => vi.clearAllMocks());

  it('does not render when closed', () => {
    const { container } = render(<CourseCompletionModal open={false} courseTitle="Tailoring" courseId="course-1" onClose={onClose} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the completion title and course name when open', () => {
    render(<CourseCompletionModal open courseTitle="Tailoring Basics" courseId="course-1" onClose={onClose} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Tailoring Basics')).toBeInTheDocument();
    expect(screen.getByTestId('social-share')).toBeInTheDocument();
  });

  it('closes from the close control', () => {
    render(<CourseCompletionModal open courseTitle="Tailoring Basics" courseId="course-1" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes from Escape', () => {
    render(<CourseCompletionModal open courseTitle="Tailoring Basics" courseId="course-1" onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
