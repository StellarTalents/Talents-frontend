// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Course } from '@/types';
import { MAX_COMPARE, useCompareStore } from './use-compare-store';

const course = (id: string) => ({ id, title: `Course ${id}` }) as Course;

describe('useCompareStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useCompareStore.setState({ courses: [] });
  });

  it('starts with an empty compare list', () => {
    const { result } = renderHook(() => useCompareStore());
    expect(result.current.courses).toEqual([]);
  });

  it('adds a course and ignores duplicate course IDs', () => {
    const { result } = renderHook(() => useCompareStore());
    act(() => { result.current.add(course('course-1')); result.current.add(course('course-1')); });
    expect(result.current.courses).toEqual([course('course-1')]);
  });

  it('removes a course by ID', () => {
    const { result } = renderHook(() => useCompareStore());
    act(() => { result.current.add(course('course-1')); result.current.add(course('course-2')); });
    act(() => { result.current.remove('course-1'); });
    expect(result.current.courses).toEqual([course('course-2')]);
  });

  it('caps the comparison list at the configured maximum', () => {
    const { result } = renderHook(() => useCompareStore());
    act(() => { for (let index = 1; index <= MAX_COMPARE + 1; index++) result.current.add(course(`course-${index}`)); });
    expect(result.current.courses).toHaveLength(MAX_COMPARE);
  });

  it('clears all compared courses', () => {
    const { result } = renderHook(() => useCompareStore());
    act(() => { result.current.add(course('course-1')); result.current.clear(); });
    expect(result.current.courses).toEqual([]);
  });
});
