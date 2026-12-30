import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { OrganizationRegistrationForm } from '@/components/public/OrganizationRegistrationForm';
import { QrAttendLogo } from '@/components/public/QrAttendLogo';
import { usePageMeta } from '@/hooks/usePageMeta';

export function RegisterPage() {
  usePageMeta(
    'Register Organization — QR Attend',
    'Set up your organization and start managing attendance with QR Attend.'
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#EEF3FF] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-orange/20"
      />

      <div className="relative grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl lg:grid-cols-12">
        {/* Form Side */}
        <div className="p-6 sm:p-9 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-brand-navy"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Link>
            <QrAttendLogo size="sm" />
          </div>

          <div className="mb-5">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">
              Register Organization
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Set up your organization and start using QR Attend.
            </p>
          </div>

          <OrganizationRegistrationForm />
        </div>

        {/* Visual Side */}
        <div className="hidden flex-col justify-between bg-[#F8FAFC] border-l border-[#E2E8F0] p-8 lg:col-span-5 lg:flex">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#16A34A]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Tenant-Isolated Workspace</span>
            </span>
            <h2 className="text-lg font-bold text-brand-navy">
              Built for Corporate, Schools, Colleges &amp; Coaching
            </h2>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Your dashboard, QR credentials, and attendance rules are automatically
              tailored to your organization type.
            </p>
          </div>

          <div className="my-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
            <img
              src="/assets/corporate-office.jpg"
              alt="Organization building"
              className="h-52 w-full object-cover"
            />
          </div>

          <p className="text-xs text-[#64748B]">
            Complete onboarding immediately after creating your organization account.
          </p>
        </div>
      </div>
    </div>
  );
}
