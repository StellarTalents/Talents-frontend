import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';

function renderModal(isOpen: boolean, onClose = vi.fn()) {
  return render(
    <KeyboardShortcutsModal isOpen={isOpen} onClose={onClose} triggerRef={createRef<HTMLElement>()} />,
  );
}

describe('KeyboardShortcutsModal', () => {
  it('renders nothing when closed', () => {
    const { container } = renderModal(false);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the keyboard shortcuts dialog when open', () => {
    renderModal(true);
    expect(screen.getByRole('dialog', { name: 'Keyboard Shortcuts' })).toBeInTheDocument();
    expect(screen.getByText('Play / Pause video')).toBeInTheDocument();
    expect(screen.getByText('Toggle Fullscreen')).toBeInTheDocument();
  });

  it('closes from either close control', () => {
    const onClose = vi.fn();
    renderModal(true, onClose);
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes when Escape is pressed', () => {
    const onClose = vi.fn();
    renderModal(true, onClose);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
