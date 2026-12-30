import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LoginForm } from '@/components/public/LoginForm';
import { QrAttendLogo } from '@/components/public/QrAttendLogo';
import { usePageMeta } from '@/hooks/usePageMeta';

export function LoginPage() {
  usePageMeta(
    'Login — QR Attend',
    'Sign in to your QR Attend organization account to manage attendance, shifts, and QR scanning.'
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#EEF3FF] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-orange/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#14213D]/10"
      />

      <div className="relative grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl md:grid-cols-12">
        {/* Left Visual Panel matching reference Login screen */}
        <div className="relative hidden overflow-hidden bg-[#14213D] md:col-span-5 md:flex md:flex-col md:justify-between md:p-8">
          <div
            aria-hidden="true"
            className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-brand-orange"
          />
          <div className="relative z-10">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
          </div>

          <div className="relative z-10 my-6 overflow-hidden rounded-2xl border border-white/15 shadow-lg">
            <img
              src="/assets/corporate-office.jpg"
              alt="Modern organization office building"
              className="h-56 w-full object-cover"
            />
          </div>

          <div className="relative z-10 text-white">
            <p className="text-sm font-bold">Smart Attendance. Simple QR Scanning.</p>
            <p className="mt-1 text-xs text-slate-300">
              Role-based workspace access for owners, admins, employees, and students.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 md:col-span-7">
          <div className="mb-6 flex items-center justify-between md:justify-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] hover:text-brand-navy md:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <QrAttendLogo size="md" />
          </div>

          <div className="mb-6 text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">
              Welcome Back!
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">Sign in to your account.</p>
          </div>

          <LoginForm />
        </div>
      </div>
    </div>
  );
}
