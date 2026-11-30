import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FAQAccordion } from './FAQAccordion';

describe('FAQAccordion', () => {
  const items = [
    { question: 'What is included?', answer: 'Everything you need to get started.' },
    { question: 'Can I cancel anytime?', answer: 'Yes, you can cancel at any time.' },
  ];

  it('renders all questions', () => {
    render(<FAQAccordion items={items} defaultOpenIndex={null} />);

    expect(screen.getByText('What is included?')).toBeInTheDocument();
    expect(screen.getByText('Can I cancel anytime?')).toBeInTheDocument();
  });

  it('expands an answer when its question is clicked', async () => {
    const user = userEvent.setup();
    render(<FAQAccordion items={items} defaultOpenIndex={null} />);

    expect(screen.getByRole('button', { name: /what is included/i })).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByRole('button', { name: /what is included/i }));

    expect(screen.getByRole('button', { name: /what is included/i })).toHaveAttribute('aria-expanded', 'true');
  });

  it('collapses an answer when its question is clicked again', async () => {
    const user = userEvent.setup();
    render(<FAQAccordion items={items} defaultOpenIndex={null} />);

    await user.click(screen.getByRole('button', { name: /what is included/i }));
    expect(screen.getByRole('button', { name: /what is included/i })).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('button', { name: /what is included/i }));
    expect(screen.getByRole('button', { name: /what is included/i })).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the search control and omits question entries when there are no items', () => {
    const { container } = render(<FAQAccordion items={[]} />);

    expect(screen.getByRole('searchbox', { name: 'Search FAQs' })).toBeInTheDocument();
    expect(container.querySelector('h3')).toBeNull();
  });
});
