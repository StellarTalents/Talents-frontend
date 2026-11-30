import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import InstructorApplicationForm from './InstructorApplicationForm';

describe('InstructorApplicationForm', () => {
  const fillValidForm = () => {
    fireEvent.change(screen.getByPlaceholderText('Name'), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByPlaceholderText('Email'), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Expertise Area'), { target: { value: 'React' } });
    fireEvent.change(screen.getByPlaceholderText('Linkedin or Portfolio URL'), { target: { value: 'https://example.com/jane' } });
    fireEvent.change(screen.getByPlaceholderText('Brief bio'), { target: { value: 'I teach practical web development.' } });
  };

  it('renders the application fields and submit action', () => {
    render(<InstructorApplicationForm />);

    expect(screen.getByPlaceholderText('Name')).toHaveValue('');
    expect(screen.getByPlaceholderText('Email')).toHaveValue('');
    expect(screen.getByPlaceholderText('Expertise Area')).toHaveValue('');
    expect(screen.getByPlaceholderText('Linkedin or Portfolio URL')).toHaveValue('');
    expect(screen.getByPlaceholderText('Brief bio')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Submit Application' })).toBeEnabled();
  });

  it('shows the schema validation errors for an empty submission', async () => {
    render(<InstructorApplicationForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Invalid email address')).toBeInTheDocument();
    expect(screen.getByText('Expertise area is required')).toBeInTheDocument();
    expect(screen.getByText('Please enter a valid URL')).toBeInTheDocument();
    expect(screen.getByText('Bio must be at least 10 characters')).toBeInTheDocument();
  });

  it('accepts valid application data and shows the success state', async () => {
    render(<InstructorApplicationForm />);
    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: 'Submit Application' }));

    expect(await screen.findByText('Application received!', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.getByText('We will get back to you soon.')).toBeInTheDocument();
  });
});
