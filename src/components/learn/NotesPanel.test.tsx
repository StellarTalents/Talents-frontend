import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotesPanel, { type Note } from './NotesPanel';

const key = 'stellartalents_notes_course-1_lesson-1';
const videoRef = { current: { currentTime: 42, play: vi.fn().mockResolvedValue(undefined) } } as any;
const sampleNotes: Note[] = [
  { id: 'note-1', timestamp: 42, text: 'Review hooks.', createdAt: '2026-11-28T12:00:00.000Z' },
  { id: 'note-2', timestamp: 120, text: 'Compare state updates.', createdAt: '2026-11-29T12:00:00.000Z' },
];

const renderPanel = () => render(
  <NotesPanel courseId="course-1" lectureId="lesson-1" videoRef={videoRef} />,
);

describe('NotesPanel', () => {
  beforeEach(() => {
    localStorage.clear();
    videoRef.current.currentTime = 42;
    vi.clearAllMocks();
  });

  it('renders the heading and empty state', () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: 'Notes' })).toBeInTheDocument();
    expect(screen.getByText(/no notes yet/i)).toBeInTheDocument();
  });

  it('loads notes from local storage', async () => {
    localStorage.setItem(key, JSON.stringify(sampleNotes));
    renderPanel();
    expect(await screen.findByText('Review hooks.')).toBeInTheDocument();
    expect(screen.getByText('Compare state updates.')).toBeInTheDocument();
  });

  it('saves a non-empty note with the current video timestamp', async () => {
    renderPanel();
    fireEvent.change(screen.getByPlaceholderText(/write a note/i), { target: { value: '  Remember this example  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Remember this example')).toBeInTheDocument();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(key) || '[]')).toEqual([
      expect.objectContaining({ text: 'Remember this example', timestamp: 42 }),
    ]));
  });

  it('does not enable save when the note is empty', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: 'Save note' })).toBeDisabled();
  });

  it('deletes a saved note', async () => {
    localStorage.setItem(key, JSON.stringify(sampleNotes));
    renderPanel();
    await screen.findByText('Review hooks.');
    fireEvent.click(screen.getAllByTitle('Delete note')[0]);

    await waitFor(() => expect(screen.queryByText('Review hooks.')).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(key) || '[]')).toEqual([sampleNotes[1]]);
  });
});
