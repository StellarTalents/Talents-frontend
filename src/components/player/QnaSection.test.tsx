import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { QnaQuestion } from '@/types';
import { QnaSection } from './QnaSection';

const questions: QnaQuestion[] = [
  {
    id: 'q1', authorName: 'Alice', authorAvatarUrl: null, isViewerAuthor: true,
    title: 'Installing the course tools', body: 'How do I install the course tools?',
    createdAt: '2026-11-28T12:00:00.000Z', upvotes: 2, viewerUpvoted: false, replies: [],
  },
  {
    id: 'q2', authorName: 'Bob', authorAvatarUrl: null,
    title: 'Certificate availability', body: 'Is there a certificate after completion?',
    createdAt: '2026-11-29T12:00:00.000Z', upvotes: 5, viewerUpvoted: false,
    replies: [{ id: 'r1', authorName: 'Instructor', authorAvatarUrl: null, isInstructor: true, text: 'Yes, it is available.', createdAt: '2026-11-29T13:00:00.000Z' }],
  },
];

describe('QnaSection', () => {
  it('shows an empty state when there are no questions', () => {
    render(<QnaSection questions={[]} />);
    expect(screen.getByText('No questions yet')).toBeInTheDocument();
    expect(screen.getByText(/be the first to ask/i)).toBeInTheDocument();
  });

  it('renders each question title, body, and author', () => {
    render(<QnaSection questions={questions} />);
    expect(screen.getByText('Installing the course tools')).toBeInTheDocument();
    expect(screen.getByText('How do I install the course tools?')).toBeInTheDocument();
    expect(screen.getByText('Certificate availability')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('shows replies when a question thread is expanded', () => {
    render(<QnaSection questions={questions} />);
    fireEvent.click(screen.getByRole('button', { name: /1 reply/i }));
    expect(screen.getByText('Yes, it is available.')).toBeInTheDocument();
    expect(screen.getAllByText('Instructor')).toHaveLength(2);
  });

  it('submits a titled question with details and adds it to the list', async () => {
    const onSubmitQuestion = vi.fn().mockResolvedValue(undefined);
    render(<QnaSection questions={[]} currentUser={{ name: 'Casey' }} onSubmitQuestion={onSubmitQuestion} />);

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Where are course files?' } });
    fireEvent.change(screen.getByLabelText('Details'), { target: { value: 'I need to download the example files.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post question' }));

    await waitFor(() => expect(onSubmitQuestion).toHaveBeenCalledWith('Where are course files?', 'I need to download the example files.'));
    expect(await screen.findByText('Where are course files?')).toBeInTheDocument();
    expect(screen.getByText('Casey')).toBeInTheDocument();
  });

  it('validates missing title and short details before submission', () => {
    const onSubmitQuestion = vi.fn();
    render(<QnaSection questions={[]} onSubmitQuestion={onSubmitQuestion} />);
    fireEvent.click(screen.getByRole('button', { name: 'Post question' }));

    expect(screen.getByText('Give your question a short title.')).toBeInTheDocument();
    expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument();
    expect(onSubmitQuestion).not.toHaveBeenCalled();
  });

  it('filters by the current viewer and searches question content', () => {
    render(<QnaSection questions={questions} />);
    fireEvent.click(screen.getByRole('button', { name: 'My Questions' }));
    expect(screen.getByText('Installing the course tools')).toBeInTheDocument();
    expect(screen.queryByText('Certificate availability')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Questions' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Search Q&A' }), { target: { value: 'certificate' } });
    expect(screen.getByText('Certificate availability')).toBeInTheDocument();
    expect(screen.queryByText('Installing the course tools')).not.toBeInTheDocument();
  });
});
