import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/services/apiClient';
import type { OrganizationType } from '@/types/auth';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s()-]{6,19}$/;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: 'Owner' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export function OrganizationRegistrationForm() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState<OrganizationType>('CORPORATE');
  const [ownerFullName, setOwnerFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (organizationName.trim().length < 2) {
      errs.organizationName = 'Organization name must be at least 2 characters.';
    }
    if (ownerFullName.trim().length < 2) {
      errs.ownerFullName = 'Owner full name is required.';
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
    setSuccessMessage(null);

    if (!validate()) return;

    const { firstName, lastName } = splitFullName(ownerFullName);
    const organizationSlug = toSlug(organizationName) || `org-${Date.now()}`;

    setIsSubmitting(true);
    try {
      await register({
        firstName,
        lastName,
        phone: phone.trim(),
        organizationName: organizationName.trim(),
        organizationSlug,
        organizationType,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        email: email.trim(),
        password,
      });
      setSuccessMessage('Organization registered! Redirecting to onboarding...');
      navigate('/dashboard/onboarding', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Registration failed. Please verify your details and try again.');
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

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-3.5">
        <FormInput
          label="Organization Name"
          name="organizationName"
          value={organizationName}
          onChange={(e) => setOrganizationName(e.target.value)}
          placeholder="Acme Technologies"
          leftIcon={<Building2 className="h-4 w-4" />}
          error={fieldErrors.organizationName}
          required
        />

        <div className="space-y-1.5">
          <label htmlFor="organizationType" className="block text-sm font-medium text-brand-navy">
            Organization Type <span className="text-brand-orange">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <select
              id="organizationType"
              name="organizationType"
              value={organizationType}
              onChange={(e) => setOrganizationType(e.target.value as OrganizationType)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-3.5 text-sm text-brand-navy focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
            >
              <option value="CORPORATE">Corporate</option>
              <option value="SCHOOL">School</option>
              <option value="COLLEGE">College</option>
              <option value="COACHING">Coaching Institute</option>
            </select>
          </div>
        </div>

        <FormInput
          label="Owner Full Name"
          name="ownerFullName"
          value={ownerFullName}
          onChange={(e) => setOwnerFullName(e.target.value)}
          placeholder="Alex Morgan"
          leftIcon={<User className="h-4 w-4" />}
          error={fieldErrors.ownerFullName}
          required
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormInput
            label="Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@company.com"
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
            placeholder="+1 555 234 5678"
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
          Create Organization
        </PrimaryButton>
      </form>

      <div className="flex items-center justify-between pt-2 text-xs text-[#64748B]">
        <Link to="/login" className="font-semibold text-brand-navy hover:text-brand-orange">
          &larr; Back to Login
        </Link>
        <Link to="/register/join" className="font-semibold text-brand-orange hover:underline">
          Joining an existing org?
        </Link>
      </div>
    </div>
  );
}
