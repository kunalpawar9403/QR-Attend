import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui';
import { ApiClientError } from '@/services/apiClient';
import { authService } from '@/services/authService';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authService.resetPassword({ token, newPassword });
      setSuccess(response.data.message);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to reset password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card padding="lg">
      <div className="mb-6 space-y-2">
        <Badge variant="teal">Password Reset</Badge>
        <h1 className="text-2xl font-bold text-brand-navy">Set New Password</h1>
        <p className="text-sm text-slate-500">
          Enter your reset token and choose a strong new password.
        </p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-control border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 space-y-2 rounded-control border border-teal-200 bg-brand-teal-soft p-3 text-xs text-teal-900">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
            <span>{success}</span>
          </div>
          <Link to="/auth/login" className="block font-semibold text-brand-blue underline">
            Sign in with your new password →
          </Link>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <Input
          label="Reset Token"
          name="token"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste your reset token"
          required
        />
        <Input
          label="New Password"
          type="password"
          name="newPassword"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          minLength={8}
          required
        />
        <Input
          label="Confirm New Password"
          type="password"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
          minLength={8}
          required
        />

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          isLoading={isSubmitting}
          leftIcon={<ShieldCheck className="h-4 w-4" />}
        >
          Update Password
        </Button>
      </form>
    </Card>
  );
}
