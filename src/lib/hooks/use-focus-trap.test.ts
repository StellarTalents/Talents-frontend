// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMobileDrawerFocusTrap } from './use-focus-trap';

function createContainer() {
  const container = document.createElement('div');
  const first = document.createElement('button');
  const middle = document.createElement('button');
  const last = document.createElement('button');
  first.textContent = 'first';
  middle.textContent = 'middle';
  last.textContent = 'last';
  container.append(first, middle, last);
  document.body.appendChild(container);
  for (const element of [first, middle, last]) {
    Object.defineProperty(element, 'offsetParent', { configurable: true, value: container });
  }
  return { container, first, middle, last };
}

describe('useMobileDrawerFocusTrap', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('does not capture focus when inactive', () => {
    const { container } = createContainer();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    const containerRef = createRef<HTMLElement>();
    containerRef.current = container;

    renderHook(() => useMobileDrawerFocusTrap({ isOpen: false, containerRef, triggerRef: createRef(), onClose: vi.fn() }));
    expect(document.activeElement).toBe(outside);
  });

  it('focuses the first visible control when activated', () => {
    const { container, first } = createContainer();
    const containerRef = createRef<HTMLElement>();
    containerRef.current = container;

    renderHook(() => useMobileDrawerFocusTrap({ isOpen: true, containerRef, triggerRef: createRef(), onClose: vi.fn() }));
    expect(document.activeElement).toBe(first);
  });

  it('wraps forward and backward tab navigation', () => {
    const { container, first, last } = createContainer();
    const containerRef = createRef<HTMLElement>();
    containerRef.current = container;
    renderHook(() => useMobileDrawerFocusTrap({ isOpen: true, containerRef, triggerRef: createRef(), onClose: vi.fn() }));

    last.focus();
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); });
    expect(document.activeElement).toBe(first);
    first.focus();
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })); });
    expect(document.activeElement).toBe(last);
  });

  it('closes on Escape and returns focus to the trigger when deactivated', () => {
    const { container } = createContainer();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    const containerRef = createRef<HTMLElement>();
    const triggerRef = createRef<HTMLElement>();
    containerRef.current = container;
    triggerRef.current = trigger;
    const onClose = vi.fn();
    const { rerender } = renderHook(({ isOpen }) => useMobileDrawerFocusTrap({ isOpen, containerRef, triggerRef, onClose }), { initialProps: { isOpen: true } });

    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
    expect(onClose).toHaveBeenCalledOnce();
    rerender({ isOpen: false });
    expect(document.activeElement).toBe(trigger);
  });

  it('handles an empty container without throwing', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const containerRef = createRef<HTMLElement>();
    containerRef.current = container;
    expect(() => renderHook(() => useMobileDrawerFocusTrap({ isOpen: true, containerRef, triggerRef: createRef(), onClose: vi.fn() }))).not.toThrow();
  });
});
