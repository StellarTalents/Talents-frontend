import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Course } from '@/types';
import { FilterDrawer } from './FilterDrawer';

// Mock the lib/utils module to keep class assertions stable
vi.mock('@/lib/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/utils')>();
  return { ...actual, cn: (...args: string[]) => args.filter(Boolean).join(' ') };
});

const defaultProps = {
  open: true,
  onClose: vi.fn(),
  courses: [] as Course[],
  resultCount: 12,
};

describe('FilterDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Visibility', () => {
    it('renders the filters when open', () => {
      render(<FilterDrawer {...defaultProps} />);
      expect(screen.getByRole('dialog', { name: 'Filter courses' })).toBeInTheDocument();
      expect(screen.getByText('Sort By')).toBeInTheDocument();
    });

    it('marks the drawer hidden from assistive technology when closed', () => {
      const { container } = render(<FilterDrawer {...defaultProps} open={false} />);
      expect(container.querySelector('.fixed.inset-0.z-50')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Interactions', () => {
    it('calls onClose when the close button is clicked', () => {
      render(<FilterDrawer {...defaultProps} />);
      const closeButton = screen.getByRole('button', { name: /close/i });
      fireEvent.click(closeButton);
      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when the backdrop is clicked', () => {
      render(<FilterDrawer {...defaultProps} />);
      const backdrop = screen.getByRole('dialog').parentElement?.firstElementChild;
      fireEvent.click(backdrop!);
      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when Escape is pressed', () => {
      render(<FilterDrawer {...defaultProps} />);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    });
  });
});
