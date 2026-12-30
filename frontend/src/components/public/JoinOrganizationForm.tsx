import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { ApiClientError } from '@/services/apiClient';
import { authService } from '@/services/authService';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s()-]{6,19}$/;

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: 'Member' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export function JoinOrganizationForm() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCode = (searchParams.get('code') ?? searchParams.get('slug') ?? '')
    .trim()
    .replace(/[.,/]+$/, '');

  const [joinCode, setJoinCode] = useState(initialCode);
  const [subjectType, setSubjectType] = useState<'EMPLOYEE' | 'STUDENT'>('EMPLOYEE');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!joinCode.trim()) {
      errs.joinCode = 'Organization invitation code is required.';
    }
    if (fullName.trim().length < 2) {
      errs.fullName = 'Full name is required.';
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      errs.phone = 'Please enter a valid phone number.';
    }
    if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
      errs.password = 'Include uppercase, lowercase, and at least one number.';
    }
    if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    const { firstName, lastName } = splitFullName(fullName);
    setIsSubmitting(true);

    try {
      const res = await authService.joinOrganization({
        joinCode: joinCode.trim(),
        firstName,
        lastName,
        email: email.trim(),
        phone: phone.trim(),
        password,
        subjectType,
      });

      navigate('/auth/pending-approval', {
        replace: true,
        state: {
          organizationName: res.data.organization.name,
          requestedSubjectType: res.data.requestedSubjectType,
        },
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to submit join request. Please verify your invitation code.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-3.5">
        <FormInput
          label="Organization Invitation Code"
          name="joinCode"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          placeholder="e.g. E8F2A723 or acme-corp"
          leftIcon={<KeyRound className="h-4 w-4" />}
          error={fieldErrors.joinCode}
          required
        />

        <div>
          <p className="mb-1.5 text-sm font-medium text-brand-navy">
            Account Role <span className="text-brand-orange">*</span>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSubjectType('EMPLOYEE')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                subjectType === 'EMPLOYEE'
                  ? 'border-brand-orange bg-[#FFF3EB] text-brand-orange'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Employee</span>
            </button>
            <button
              type="button"
              onClick={() => setSubjectType('STUDENT')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                subjectType === 'STUDENT'
                  ? 'border-brand-orange bg-[#FFF3EB] text-brand-orange'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              <span>Student</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Administrator approval is required before attendance access is granted.
          </p>
        </div>

        <FormInput
          label="Full Name"
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Priya Sharma"
          leftIcon={<User className="h-4 w-4" />}
          error={fieldErrors.fullName}
          required
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormInput
            label="Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="member@organization.com"
            autoComplete="email"
            leftIcon={<Mail className="h-4 w-4" />}
            error={fieldErrors.email}
            required
          />

          <FormInput
            label="Phone Number"
            type="tel"
            name="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 555 019 2834"
            autoComplete="tel"
            leftIcon={<Phone className="h-4 w-4" />}
            error={fieldErrors.phone}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormInput
            label="Password"
            type="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 8 chars"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            allowPasswordToggle
            error={fieldErrors.password}
            required
          />

          <FormInput
            label="Confirm Password"
            type="password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            allowPasswordToggle
            error={fieldErrors.confirmPassword}
            required
          />
        </div>

        <PrimaryButton
          type="submit"
          variant="orange"
          size="lg"
          isLoading={isSubmitting}
          className="mt-2 w-full"
        >
          Request to Join
        </PrimaryButton>
      </form>

      <div className="flex items-center justify-between pt-2 text-xs text-[#64748B]">
        <Link to="/login" className="font-semibold text-brand-navy hover:text-brand-orange">
          &larr; Back to Login
        </Link>
        <Link
          to="/register/organization"
          className="font-semibold text-brand-orange hover:underline"
        >
          Creating a new org?
        </Link>
      </div>
    </div>
  );
}
