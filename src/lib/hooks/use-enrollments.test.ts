// @vitest-environment jsdom
import { createElement, type PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreateEnrollment, useCurrentUser, useMyEnrollments, useUpdateUser } from './use-enrollments';

const api = vi.hoisted(() => ({
  getMy: vi.fn(), create: vi.fn(), getMe: vi.fn(), updateMe: vi.fn(),
  getInstructorStats: vi.fn(),
}));

vi.mock('@/lib/api/services', () => ({
  enrollmentsApi: { getMy: api.getMy, create: api.create },
  usersApi: { getMe: api.getMe, updateMe: api.updateMe, getInstructorStats: api.getInstructorStats },
}));

function createHarness() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => createElement(QueryClientProvider, { client }, children);
  return { client, wrapper };
}

describe('enrollment and user query hooks', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('loads the current user enrollments with default pagination', async () => {
    api.getMy.mockResolvedValueOnce([{ id: 'enrollment-1', courseId: 'course-1' }]);
    const { wrapper } = createHarness();
    const { result } = renderHook(() => useMyEnrollments(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.getMy).toHaveBeenCalledWith(1, 20);
    expect(result.current.data).toEqual([{ id: 'enrollment-1', courseId: 'course-1' }]);
  });

  it('uses the requested enrollment page and limit', async () => {
    api.getMy.mockResolvedValueOnce([]);
    const { wrapper } = createHarness();
    const { result } = renderHook(() => useMyEnrollments(3, 5), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.getMy).toHaveBeenCalledWith(3, 5);
  });

  it('exposes enrollment fetch errors', async () => {
    api.getMy.mockRejectedValueOnce(new Error('Enrollment service unavailable'));
    const { wrapper } = createHarness();
    const { result } = renderHook(() => useMyEnrollments(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ message: 'Enrollment service unavailable' });
  });

  it('loads the current user profile', async () => {
    api.getMe.mockResolvedValueOnce({ id: 'user-1', name: 'Sam' });
    const { wrapper } = createHarness();
    const { result } = renderHook(() => useCurrentUser(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ id: 'user-1', name: 'Sam' });
  });

  it('creates an enrollment and invalidates enrollment and course caches', async () => {
    api.create.mockResolvedValueOnce({ courseId: 'course-1', id: 'enrollment-2' });
    const { client, wrapper } = createHarness();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useCreateEnrollment(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ courseId: 'course-1', txHash: 'tx-1', amountPaid: 12 });
    });
    expect(api.create).toHaveBeenCalledWith({ courseId: 'course-1', txHash: 'tx-1', amountPaid: 12 });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['enrollments'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['courses', 'course-1'] });
  });

  it('updates the current profile and invalidates its cache', async () => {
    api.updateMe.mockResolvedValueOnce({ id: 'user-1', name: 'Updated' });
    const { client, wrapper } = createHarness();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useUpdateUser(), { wrapper });
    await act(async () => { await result.current.mutateAsync({ name: 'Updated' }); });
    expect(api.updateMe).toHaveBeenCalledWith({ name: 'Updated' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['users', 'me'] });
  });
});
