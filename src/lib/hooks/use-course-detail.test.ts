// @vitest-environment jsdom
import { createElement, type PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCourseDetail, useEnrollmentStatus } from './use-course-detail';

const api = vi.hoisted(() => ({ get: vi.fn(), isEnrolled: vi.fn() }));
vi.mock('@/lib/api/services', () => ({ coursesApi: { get: api.get }, enrollmentsApi: { isEnrolled: api.isEnrolled } }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: PropsWithChildren) =>
    createElement(QueryClientProvider, { client }, children);
  return Wrapper;
}

describe('course detail and enrollment status queries', () => {
  beforeEach(() => vi.clearAllMocks());

  it('does not load course detail without an ID', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCourseDetail(), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(api.get).not.toHaveBeenCalled();
  });

  it('loads the requested course', async () => {
    api.get.mockResolvedValueOnce({ id: 'course-1', title: 'React Basics' });
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCourseDetail('course-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.get).toHaveBeenCalledWith('course-1');
    expect(result.current.data).toEqual({ id: 'course-1', title: 'React Basics' });
  });

  it('exposes an error when a course cannot be loaded', async () => {
    api.get.mockRejectedValueOnce(new Error('Course not found'));
    const wrapper = createWrapper();
    const { result } = renderHook(() => useCourseDetail('missing'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ message: 'Course not found' });
  });

  it('checks whether the current user is enrolled in a course', async () => {
    api.isEnrolled.mockResolvedValueOnce(true);
    const wrapper = createWrapper();
    const { result } = renderHook(() => useEnrollmentStatus('course-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.isEnrolled).toHaveBeenCalledWith('course-1');
    expect(result.current.data).toBe(true);
  });

  it('does not check enrollment when the course ID is absent', () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useEnrollmentStatus(), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(api.isEnrolled).not.toHaveBeenCalled();
  });
});
