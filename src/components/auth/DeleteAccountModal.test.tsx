import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteAccountModal from './DeleteAccountModal';

const { deleteAccountMock, routerReplaceMock } = vi.hoisted(() => ({
  deleteAccountMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: routerReplaceMock }) }));
vi.mock('@/lib/hooks/use-auth-store', () => ({
  useAuthStore: (selector: (state: { deleteAccount: typeof deleteAccountMock }) => unknown) =>
    selector({ deleteAccount: deleteAccountMock }),
}));

function renderOpenModal(onClose = vi.fn()) {
  render(<DeleteAccountModal open onClose={onClose} />);
  return onClose;
}

async function continueToPasswordStep() {
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByLabelText('Current password');
}

describe('DeleteAccountModal', () => {
  beforeEach(() => {
    deleteAccountMock.mockReset();
    routerReplaceMock.mockReset();
  });

  it('renders nothing when closed', () => {
    render(<DeleteAccountModal open={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains that the user must acknowledge the deletion before continuing', async () => {
    renderOpenModal();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please confirm that you understand.');
  });

  it('requires the current password after the consequences are acknowledged', async () => {
    renderOpenModal();
    await continueToPasswordStep();
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Current password is required.');
    expect(deleteAccountMock).not.toHaveBeenCalled();
  });

  it('shows a server error if the password is rejected', async () => {
    deleteAccountMock.mockRejectedValue({ response: { data: { message: 'Incorrect password' } } });
    renderOpenModal();
    await continueToPasswordStep();
    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect password');
  });

  it('confirms deletion after the account service succeeds', async () => {
    deleteAccountMock.mockResolvedValue(undefined);
    renderOpenModal();
    await continueToPasswordStep();
    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'valid-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    expect(await screen.findByRole('heading', { name: 'Your account has been deleted' })).toBeInTheDocument();
    expect(deleteAccountMock).toHaveBeenCalledWith('valid-password');
  });
});
