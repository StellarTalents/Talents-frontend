import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LeaderboardTable } from './LeaderboardTable';
import type { LeaderboardEntry } from '@/types';

vi.mock('@/lib/utils', () => ({
  cn: (...args: string[]) => args.filter(Boolean).join(' '),
}));

const entries: LeaderboardEntry[] = [
  { rank: 1, userId: 'user-1', name: 'Alice Johnson', avatarUrl: null, coursesCompleted: 12, hoursLearned: 45, streakDays: 30 },
  { rank: 2, userId: 'user-2', name: 'Bob Smith', avatarUrl: null, coursesCompleted: 8, hoursLearned: 32, streakDays: 12 },
  { rank: 3, userId: 'user-3', name: 'Carol White', avatarUrl: null, coursesCompleted: 6, hoursLearned: 20, streakDays: 5 },
];

describe('LeaderboardTable', () => {
  it('shows loading feedback without rendering stale entries', () => {
    render(<LeaderboardTable entries={entries} isLoading />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Alice Johnson')).not.toBeInTheDocument();
  });

  it('shows an empty state when no entries have been recorded', () => {
    render(<LeaderboardTable entries={[]} />);
    expect(screen.getByText(/no .*yet/i)).toBeInTheDocument();
  });

  it('renders rankings and each learner metric in an accessible table', () => {
    render(<LeaderboardTable entries={entries} />);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /rank/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /student/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /courses/i })).toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    expect(within(rows[1]).getByText('12')).toBeInTheDocument();
    expect(within(rows[1]).getByText('45h')).toBeInTheDocument();
    expect(rows[1]).toHaveTextContent('30d');
    expect(within(rows[2]).getByText('8')).toBeInTheDocument();
  });

  it('highlights the signed-in learner and labels their row', () => {
    render(<LeaderboardTable entries={entries} currentUserId="user-2" />);
    const row = screen.getAllByRole('row').find((candidate) => candidate.getAttribute('aria-current') === 'true');
    expect(row).toBeDefined();
    expect(within(row!).getByText('Bob Smith')).toBeInTheDocument();
    expect(within(row!).getByText('You')).toBeInTheDocument();
  });

  it('offers a retry action when loading failed', () => {
    const onRetry = vi.fn();
    render(<LeaderboardTable entries={[]} error="Network down" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Network down');
    screen.getByRole('button', { name: /retry loading leaderboard/i }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
