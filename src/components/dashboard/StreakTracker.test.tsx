import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import StreakTracker, { recordLearningSession } from './StreakTracker';

const STORAGE_KEY = 'stellartalents-streak-data';
const today = () => new Date().toISOString().split('T')[0];

describe('StreakTracker', () => {
  beforeEach(() => localStorage.clear());

  it('renders the persisted learning streak and longest streak', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ currentStreak: 5, longestStreak: 8, lastActiveDate: today(), activityDays: [today()] }));
    render(<StreakTracker />);
    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument());
    expect(screen.getByText(/longest streak: 8 days/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learning Streak' })).toBeInTheDocument();
  });

  it('shows zero when there is no saved activity', async () => {
    render(<StreakTracker />);
    expect(await screen.findByText('0')).toBeInTheDocument();
    expect(screen.getByText(/start a new streak today/i)).toBeInTheDocument();
  });

  it('ignores a learning session shorter than five minutes', () => {
    recordLearningSession(4);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('starts a streak after a qualifying learning session', () => {
    recordLearningSession(5);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')).toMatchObject({ currentStreak: 1, longestStreak: 1, lastActiveDate: today() });
  });

  it('does not increment the streak more than once on the same day', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ currentStreak: 3, longestStreak: 4, lastActiveDate: today(), activityDays: [today()] }));
    recordLearningSession(10);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').currentStreak).toBe(3);
  });
});
