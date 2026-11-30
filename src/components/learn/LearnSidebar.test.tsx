import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CourseModule } from '@/types';
import { LearnSidebar } from './LearnSidebar';

const modules = [
  {
    id: 'module-1', courseId: 'course-1', title: 'React Foundations', position: 0,
    lessons: [
      { id: 'lesson-1', moduleId: 'module-1', title: 'Introduction to React', videoDuration: 300 },
      { id: 'lesson-2', moduleId: 'module-1', title: 'Hooks Deep Dive', videoDuration: 720 },
    ],
  },
  {
    id: 'module-2', courseId: 'course-1', title: 'Advanced Topics', position: 1,
    lessons: [{ id: 'lesson-3', moduleId: 'module-2', title: 'Advanced Patterns', videoDuration: 60 }],
  },
] as CourseModule[];

describe('LearnSidebar', () => {
  it('renders the curriculum heading, modules, and lesson options', () => {
    render(<LearnSidebar modules={modules} />);
    expect(screen.getByRole('heading', { name: 'Course Curriculum' })).toBeInTheDocument();
    expect(screen.getByText('React Foundations')).toBeInTheDocument();
    expect(screen.getByText('Introduction to React')).toBeInTheDocument();
    expect(screen.getByText('Hooks Deep Dive')).toBeInTheDocument();
  });

  it('expands another module and selects a lesson', () => {
    const onSelectLesson = vi.fn();
    render(<LearnSidebar modules={modules} onSelectLesson={onSelectLesson} />);
    fireEvent.click(screen.getByRole('button', { name: /advanced topics/i }));
    fireEvent.click(screen.getByRole('option', { name: /advanced patterns/i }));
    expect(onSelectLesson).toHaveBeenCalledWith('lesson-3');
  });

  it('marks the current lesson and completed lessons accessibly', () => {
    render(<LearnSidebar modules={modules} currentLessonId="lesson-2" completedLessonIds={['lesson-1']} />);
    expect(screen.getByRole('option', { name: /hooks deep dive/i })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('1/3 completed')).toBeInTheDocument();
  });

  it('filters lessons by the search input', () => {
    render(<LearnSidebar modules={modules} />);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search lessons' }), { target: { value: 'hooks' } });
    expect(screen.getByRole('option', { name: /hooks deep dive/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /introduction to react/i })).not.toBeInTheDocument();
    expect(screen.getByText('1 lesson found')).toBeInTheDocument();
  });

  it('expands and collapses all modules', () => {
    render(<LearnSidebar modules={modules} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand All' }));
    expect(screen.getByText('Advanced Patterns')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Collapse All' }));
    expect(screen.queryByText('Advanced Patterns')).not.toBeInTheDocument();
  });

  it('renders safely with an empty module list', () => {
    render(<LearnSidebar modules={[]} />);
    expect(screen.getByRole('heading', { name: 'Course Curriculum' })).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });
});
