import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Users } from 'lucide-react';
import { QrAttendLogo } from '@/components/public/QrAttendLogo';
import { usePageMeta } from '@/hooks/usePageMeta';

export function RegisterSelectionPage() {
  usePageMeta(
    'Create Your Account — QR Attend',
    'Choose how you want to register: create a new organization or join an existing workspace on QR Attend.'
  );

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#EEF3FF] px-4 py-12">
      {/* Subtle decorative corner accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-orange/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#14213D]/10"
      />

      <div className="relative w-full max-w-2xl rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xl sm:p-10">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] transition-colors hover:text-brand-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <QrAttendLogo size="sm" />
          <div className="w-10" />
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
            Create Your Account
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Choose how you want to register.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Card 1: Create Organization */}
          <Link
            to="/register/organization"
            className="group flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-6 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-orange/50 hover:bg-white hover:shadow-md"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF3FF] text-brand-navy transition-colors group-hover:bg-brand-navy group-hover:text-white">
              <Building2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-brand-navy">Create Organization</h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[#64748B]">
              For company owners, school administrators and coaching institute owners.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-orange px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors group-hover:bg-brand-orange-bright">
              <span>Create Organization</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          {/* Card 2: Join Organization */}
          <Link
            to="/register/join"
            className="group flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-6 text-center transition-all duration-200 hover:-translate-y-1 hover:border-brand-orange/50 hover:bg-white hover:shadow-md"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF3FF] text-brand-navy transition-colors group-hover:bg-brand-navy group-hover:text-white">
              <Users className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-brand-navy">Join Organization</h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[#64748B]">
              For employees, students and teachers joining an existing organization.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-orange px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors group-hover:bg-brand-orange-bright">
              <span>Join Organization</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>

        <p className="mt-7 text-center text-xs text-[#64748B]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-orange hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
