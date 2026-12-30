import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { FormInput } from '@/components/public/FormInput';
import { PrimaryButton } from '@/components/public/PrimaryButton';
import { QrAttendLogo } from '@/components/public/QrAttendLogo';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ApiClientError } from '@/services/apiClient';
import { authService } from '@/services/authService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  usePageMeta(
    'Forgot Password — QR Attend',
    'Request a password reset link for your QR Attend account.'
  );

  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldError(undefined);
    setSuccessMessage(null);
    setDevResetToken(null);

    if (!EMAIL_REGEX.test(email.trim())) {
      setFieldError('Please enter a valid registered email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authService.forgotPassword({ email: email.trim() });
      setSuccessMessage(response.data.message);
      if (response.data.devResetToken) {
        setDevResetToken(response.data.devResetToken);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to process password reset request.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#EEF3FF] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-orange/20"
      />

      <div className="relative w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl sm:p-9">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-brand-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Login</span>
          </Link>
          <QrAttendLogo size="sm" />
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">
            Forgot Password
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Enter your registered email address and we will send you a password reset link.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="mb-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              <span>{successMessage}</span>
            </div>
            {devResetToken ? (
              <div className="pt-1">
                <Link
                  to={`/auth/reset-password?token=${encodeURIComponent(devResetToken)}`}
                  className="font-semibold text-brand-orange underline"
                >
                  Continue to Reset Password &rarr;
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <FormInput
            label="Registered Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organization.com"
            autoComplete="email"
            leftIcon={<Mail className="h-4 w-4" />}
            error={fieldError}
            required
          />

          <PrimaryButton
            type="submit"
            variant="orange"
            size="lg"
            isLoading={isSubmitting}
            className="w-full"
          >
            Send Reset Link
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}
