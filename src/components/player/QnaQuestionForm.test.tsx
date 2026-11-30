import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QnaQuestionForm } from './QnaQuestionForm';

describe('QnaQuestionForm', () => {
  const onSubmit = vi.fn<(...args: [string, string]) => Promise<void>>();
  beforeEach(() => { vi.clearAllMocks(); onSubmit.mockResolvedValue(undefined); });

  it('renders title and detail fields with the post action', () => {
    render(<QnaQuestionForm onSubmit={onSubmit} />);
    expect(screen.getByLabelText('Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Details')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Post question' })).toBeEnabled();
  });

  it('validates a missing title and short details', () => {
    render(<QnaQuestionForm onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Post question' }));
    expect(screen.getByText('Give your question a short title.')).toBeInTheDocument();
    expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the trimmed title and body and clears the fields', async () => {
    render(<QnaQuestionForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: '  Progress question  ' } });
    fireEvent.change(screen.getByLabelText('Details'), { target: { value: '  How can I restart my lesson?  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post question' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('Progress question', 'How can I restart my lesson?'));
    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue(''));
    expect(screen.getByLabelText('Details')).toHaveValue('');
  });

  it('disables posting while the submit callback is pending', async () => {
    let resolve: () => void = () => {};
    onSubmit.mockReturnValueOnce(new Promise<void>((done) => { resolve = done; }));
    render(<QnaQuestionForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'A question' } });
    fireEvent.change(screen.getByLabelText('Details'), { target: { value: 'Here are enough question details.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post question' }));
    expect(screen.getByRole('button', { name: 'Post question' })).toBeDisabled();
    resolve();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Post question' })).toBeEnabled());
  });

  it('trims whitespace and refuses blank details', () => {
    render(<QnaQuestionForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'A question' } });
    fireEvent.change(screen.getByLabelText('Details'), { target: { value: '      ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post question' }));
    expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
