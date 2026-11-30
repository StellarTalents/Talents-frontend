import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { QnaQuestion } from '@/types';
import { QuestionCard } from './QuestionCard';

vi.mock('@/lib/utils', () => ({ cn: (...args: string[]) => args.filter(Boolean).join(' ') }));

const question: QnaQuestion = {
  id: 'q-1', authorName: 'Jordan Lee', authorAvatarUrl: null, isViewerAuthor: true,
  title: 'How do I reset my progress?', body: 'I would like to start the lesson again.',
  createdAt: '2026-11-29T12:00:00.000Z', upvotes: 3, viewerUpvoted: false,
  replies: [{ id: 'r-1', authorName: 'Instructor Sam', authorAvatarUrl: null, isInstructor: true, text: 'Use the progress menu.', createdAt: '2026-11-29T13:00:00.000Z' }],
};
const renderCard = (props: Partial<React.ComponentProps<typeof QuestionCard>> = {}) => render(
  <QuestionCard question={question} onUpvote={vi.fn()} onReply={vi.fn().mockResolvedValue(undefined)} {...props} />,
);

describe('QuestionCard', () => {
  it('renders the author, title, and question details', () => {
    renderCard();
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.getByText('How do I reset my progress?')).toBeInTheDocument();
    expect(screen.getByText('I would like to start the lesson again.')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
  });

  it('calls the upvote callback for this question', () => {
    const onUpvote = vi.fn();
    renderCard({ onUpvote });
    fireEvent.click(screen.getByRole('button', { name: 'Upvote this question' }));
    expect(onUpvote).toHaveBeenCalledWith('q-1');
  });

  it('shows replies when the reply thread is expanded', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: '1 reply' }));
    expect(screen.getByText('Use the progress menu.')).toBeInTheDocument();
    expect(screen.getByText('Instructor')).toBeInTheDocument();
  });

  it('opens the reply editor and submits a reply', async () => {
    const onReply = vi.fn().mockResolvedValue(undefined);
    renderCard({ onReply, question: { ...question, replies: [] } });
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
    fireEvent.change(screen.getByLabelText('Write a reply'), { target: { value: 'Try the progress menu.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post reply' }));
    await waitFor(() => expect(onReply).toHaveBeenCalledWith('q-1', 'Try the progress menu.'));
    expect(screen.queryByLabelText('Write a reply')).not.toBeInTheDocument();
  });

  it('shows an empty-replies message when the thread is expanded', () => {
    renderCard({ question: { ...question, replies: [] } });
    fireEvent.click(screen.getByRole('button', { name: '0 replies' }));
    expect(screen.getByText(/no replies yet/i)).toBeInTheDocument();
  });
});
