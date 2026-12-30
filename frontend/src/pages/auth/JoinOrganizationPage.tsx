import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { JoinOrganizationForm } from '@/components/public/JoinOrganizationForm';
import { QrAttendLogo } from '@/components/public/QrAttendLogo';
import { usePageMeta } from '@/hooks/usePageMeta';

export function JoinOrganizationPage() {
  usePageMeta(
    'Join Organization — QR Attend',
    'Enter your organization invitation code to request employee or student access on QR Attend.'
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#EEF3FF] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-orange/20"
      />

      <div className="relative w-full max-w-xl rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl sm:p-9">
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
            Join Your Organization
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Enter your organization invitation code to submit a membership request.
          </p>
        </div>

        <JoinOrganizationForm />
      </div>
    </div>
  );
}
