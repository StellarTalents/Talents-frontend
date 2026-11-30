import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import QuizTimer from './QuizTimer';

describe('QuizTimer', () => {
  it('formats the controlled seconds remaining', () => {
    render(<QuizTimer secondsLeft={90} />);
    expect(screen.getByText('1:30')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveAttribute('aria-label', 'Time remaining: 1:30');
  });

  it('updates when its owner supplies a new remaining time', () => {
    const view = render(<QuizTimer secondsLeft={90} />);
    view.rerender(<QuizTimer secondsLeft={65} />);
    expect(screen.getByText('1:05')).toBeInTheDocument();
  });

  it('exposes the warning state for low remaining time', () => {
    render(<QuizTimer secondsLeft={20} isWarning />);
    expect(screen.getByRole('timer')).toHaveAttribute('data-warning', 'true');
  });

  it('clamps expired time to zero', () => {
    render(<QuizTimer secondsLeft={-1} />);
    expect(screen.getByText('0:00')).toBeInTheDocument();
  });
});
