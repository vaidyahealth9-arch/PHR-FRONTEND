import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PasswordModal } from '../PasswordModal';
import { authApi } from '../../api/client';
import * as phoneOtp from '../../utils/phoneOtp';

vi.mock('../../api/client', () => ({
  authApi: {
    setPassword: vi.fn(),
  },
}));

describe('PasswordModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('authenticates via OTP before setting a password', async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    vi.spyOn(phoneOtp, 'sendPhoneOtp').mockResolvedValue({
      verificationId: 'mock-id',
      confirm: vi.fn().mockResolvedValue({
        user: { getIdToken: vi.fn().mockResolvedValue('mock-id-token') },
      }),
    } as never);
    vi.mocked(authApi.setPassword).mockResolvedValue({ data: { message: 'ok' } } as never);

    render(
      <PasswordModal
        isOpen={true}
        onClose={onClose}
        phoneNumber="9800122899"
        hasPassword={false}
        onSuccess={onSuccess}
      />
    );

    expect(screen.getByText('Add Password')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Enter 6-digit OTP/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Enter 6-digit OTP/i), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }));

    await waitFor(() => {
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'secret123' },
    });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Password' }));

    await waitFor(() => {
      expect(authApi.setPassword).toHaveBeenCalledWith('secret123', 'mock-id-token');
      expect(onSuccess).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('renders Reset Password title when user already has a password', () => {
    render(
      <PasswordModal
        isOpen={true}
        onClose={vi.fn()}
        phoneNumber="9800122899"
        hasPassword={true}
        onSuccess={vi.fn()}
      />
    );

    expect(screen.getByText('Reset Password')).toBeInTheDocument();
  });

  it('allows entering mobile number when profile phoneNumber is missing', () => {
    render(
      <PasswordModal
        isOpen={true}
        onClose={vi.fn()}
        phoneNumber={null}
        hasPassword={false}
        onSuccess={vi.fn()}
      />
    );

    const sendBtn = screen.getByRole('button', { name: 'Send OTP' });
    expect(sendBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Registered Mobile Number'), {
      target: { value: '9800122899' },
    });
    expect(sendBtn).toBeEnabled();
  });
});
