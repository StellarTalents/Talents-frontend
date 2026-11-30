import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import StudentDashboard from './StudentDashboard';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href} {...props}>{children}</a>,
}));

describe('StudentDashboard', () => {
  it('renders the welcome heading for the learner', () => {
    render(<StudentDashboard name="Test Student" />);
    expect(screen.getByRole('heading', { name: 'Welcome back, Test Student' })).toBeInTheDocument();
    expect(screen.getByText(/what's happening with your learning/i)).toBeInTheDocument();
  });

  it('renders the default in-progress courses and progress values', () => {
    render(<StudentDashboard />);
    expect(screen.getByText('React Basics')).toBeInTheDocument();
    expect(screen.getByText('Advanced CSS')).toBeInTheDocument();
    expect(screen.getByText('32%')).toBeInTheDocument();
    expect(screen.getByText('67%')).toBeInTheDocument();
  });

  it('renders provided courses as links to their learn pages', () => {
    render(<StudentDashboard inProgress={[{ id: 'c1', title: 'Intro to Testing', progress: 40, href: '/learn/c1' }]} />);
    expect(screen.getByRole('link', { name: /intro to testing/i })).toHaveAttribute('href', '/learn/c1');
    expect(screen.getByText('40%')).toBeInTheDocument();
  });

  it('shows the empty-state browse link when there are no in-progress courses', () => {
    render(<StudentDashboard inProgress={[]} />);
    expect(screen.getByText(/no in-progress courses yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse courses' })).toHaveAttribute('href', '/');
  });

  it('renders supplied quick stats and certificate summary', () => {
    render(<StudentDashboard stats={[{ label: 'Courses', value: 7 }, { label: 'Certificates', value: 2 }]} />);
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText(/you have 2 certificates/i)).toBeInTheDocument();
  });

  it('provides the course, browse, and certificates navigation links', () => {
    render(<StudentDashboard />);
    expect(screen.getByRole('link', { name: 'My Courses' })).toHaveAttribute('href', '/dashboard/courses');
    expect(screen.getByRole('link', { name: 'Browse' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'View certificates' })).toHaveAttribute('href', '/dashboard/certificates');
  });
});
