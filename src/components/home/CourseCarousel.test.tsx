import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CourseCarousel } from './CourseCarousel';
import type { Course } from '@/types';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href} {...props}>{children}</a>,
}));

// Mock next/navigation's useRouter — the hover-prefetch hook calls router.prefetch()
const mockPrefetch = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    prefetch: mockPrefetch,
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: function MockImage({ src, alt, className, priority }: any) {
    return <img src={src} alt={alt} className={className} data-priority={priority} />;
  },
}));

// Mock the wishlist store used by CourseCard
vi.mock('@/lib/hooks/use-wishlist-store', () => ({
  useIsWishlisted: vi.fn(() => false),
  useWishlistStore: vi.fn(() => ({ toggle: vi.fn() })),
}));

// Mock the lib/utils module
vi.mock('@/lib/utils', () => ({
  cn: (...args: string[]) => args.filter(Boolean).join(' '),
  courseTotalMins: vi.fn((mins: number) => Math.floor(mins / 60)),
  formatUsdc: vi.fn((price: number) => `$${price.toFixed(2)}`),
  levelChip: vi.fn(() => 'bg-stellartalents-lilac text-stellartalents-deep px-2 py-1 text-xs rounded'),
}));

const makeCourse = (id: string, title: string): Course => ({
  id,
  title,
  description: 'A representative course description.',
  category: 'Web Development',
  level: 'INTERMEDIATE',
  price: 49.99,
  originalPrice: 99.99,
  thumbnailUrl: 'https://example.com/thumbnail.jpg',
  totalDuration: 3600,
  totalLessons: 24,
  rating: 4.5,
  reviewCount: 1250,
  instructor: { id: 'instructor-1', name: 'John Doe', avatarUrl: null },
  status: 'ACTIVE',
  badge: 'bestseller',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const courses: Course[] = [
  makeCourse('course-1', 'Intro to React'),
  makeCourse('course-2', 'Advanced TypeScript'),
  makeCourse('course-3', 'Testing with Vitest'),
];

const renderCarousel = (props: Partial<React.ComponentProps<typeof CourseCarousel>> = {}) =>
  render(<CourseCarousel title="Featured courses" seeAllHref="/courses" courses={courses} {...props} />);

// jsdom does not implement window.matchMedia — stub it so the hover-prefetch
// hook can detect pointer devices.
const originalMatchMedia = window.matchMedia;

function stubMatchMedia(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe('CourseCarousel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubMatchMedia(true);
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
    Object.defineProperty(HTMLElement.prototype, 'scrollBy', { configurable: true, value: vi.fn() });
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  describe('Populated state', () => {
    it('renders a card for each course', () => {
      renderCarousel();
      courses.forEach((course) => {
        expect(screen.getByText(course.title)).toBeInTheDocument();
      });
    });

    it('renders the section heading when a title is provided', () => {
      renderCarousel({ title: 'Popular courses' });
      expect(screen.getByText(/popular courses/i)).toBeInTheDocument();
    });

    it('links each card to its course detail page', () => {
      renderCarousel();
      expect(screen.getByRole('link', { name: `View course: ${courses[0].title}` })).toHaveAttribute('href', `/dashboard/courses/${courses[0].id}`);
      expect(screen.getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/courses');
    });
  });

  describe('Empty state', () => {
    it('renders nothing meaningful when there are no courses', () => {
      const { container } = renderCarousel({ courses: [] });
      expect(screen.getByText('No courses to show here yet.')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'See all' })).toBeInTheDocument();
      expect(container).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('renders without crashing while loading', () => {
      const { container } = renderCarousel({ courses: [], loading: true, skeletonCount: 2 });
      expect(container).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'See all' })).toBeInTheDocument();
    });
  });

  describe('Interaction', () => {
    it('scrolls the track when a next control is clicked', () => {
      renderCarousel();
      const scrollTo = vi.spyOn(HTMLElement.prototype, 'scrollTo');
      const secondDot = screen.getByRole('tab', { name: 'Go to slide 2' });
      fireEvent.click(secondDot);
      expect(scrollTo).toHaveBeenCalled();
    });
  });
});
