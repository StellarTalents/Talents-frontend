// @vitest-environment jsdom
import { createElement, type PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCourseCategories, useCourses, usePendingCourses } from './use-courses';

const api = vi.hoisted(() => ({ list: vi.fn(), getCategories: vi.fn(), getPending: vi.fn() }));
vi.mock('@/lib/api/services', () => ({ coursesApi: api }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: PropsWithChildren) =>
    createElement(QueryClientProvider, { client }, children);
  return Wrapper;
}

describe('useCourses queries', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches the course list and its initial loading state', async () => {
    api.list.mockResolvedValueOnce({ data: [{ id: 'course-1', title: 'React' }] });
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCourses(), { wrapper });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ data: [{ id: 'course-1', title: 'React' }] });
  });

  it('passes list filters to the API', async () => {
    api.list.mockResolvedValueOnce({ data: [] });
    const wrapper = createWrapper();
    const filters = { category: 'Design', level: 'BEGINNER', page: 2 };
    const { result } = renderHook(() => useCourses(filters), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.list).toHaveBeenCalledWith(filters);
  });

  it('exposes an API failure from the course list query', async () => {
    api.list.mockRejectedValueOnce(new Error('Course service unavailable'));
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCourses(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ message: 'Course service unavailable' });
  });

  it('loads the course categories', async () => {
    api.getCategories.mockResolvedValueOnce(['Design', 'Development']);
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCourseCategories(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(['Design', 'Development']);
  });

  it('loads pending courses for the admin queue', async () => {
    api.getPending.mockResolvedValueOnce([{ id: 'pending-1' }]);
    const wrapper = createWrapper();
    const { result } = renderHook(() => usePendingCourses(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ id: 'pending-1' }]);
  });
});
