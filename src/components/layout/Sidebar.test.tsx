import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

const { mockPathname } = vi.hoisted(() => ({ mockPathname: vi.fn(() => '/dashboard/my-courses') }));

vi.mock('next/navigation', () => ({ usePathname: () => mockPathname() }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.ComponentProps<'a'> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('@/lib/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/utils')>();
  return { ...actual, cn: (...args: string[]) => args.filter(Boolean).join(' ') };
});

describe('Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname.mockReturnValue('/dashboard/my-courses');
    window.localStorage.clear();
  });

  it('renders the student navigation links', () => {
    render(<Sidebar />);
    expect(screen.getByRole('navigation', { hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Courses', hidden: true })).toHaveAttribute(
      'href',
      '/dashboard/my-courses',
    );
    expect(screen.getByRole('link', { name: 'Progress', hidden: true })).toHaveAttribute(
      'href',
      '/dashboard/progress',
    );
  });

  it('marks the current route for assistive technology', () => {
    render(<Sidebar />);
    expect(screen.getByRole('link', { name: 'My Courses', hidden: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('collapses and expands the sidebar', () => {
    render(<Sidebar />);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar', hidden: true }));
    expect(screen.getByRole('button', { name: 'Expand sidebar', hidden: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar', hidden: true }));
    expect(screen.getByRole('button', { name: 'Collapse sidebar', hidden: true })).toBeInTheDocument();
  });
});
