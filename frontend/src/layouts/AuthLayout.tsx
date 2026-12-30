import { Outlet, Link } from 'react-router-dom';
import { QrCode, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <aside className="flex flex-col justify-between bg-brand-navy px-6 py-8 text-brand-white lg:w-[440px] lg:px-10 lg:py-12">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-control bg-brand-blue text-brand-white">
              <QrCode className="h-6 w-6" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">QR Attend</span>
              <span className="block text-xs text-slate-300">
                Multi-Tenant Attendance SaaS
              </span>
            </div>
          </Link>
        </div>

        <div className="my-8 hidden space-y-4 lg:block">
          <Badge variant="teal">Stage 1: Foundation</Badge>
          <h2 className="text-2xl font-bold leading-snug">
            Enterprise-grade QR attendance management for modern organizations.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Web-only multi-tenant workspace designed for secure session verification,
            real-time check-ins, and organizational analytics.
          </p>
        </div>

        <div className="hidden items-center gap-2 text-xs text-slate-400 lg:flex">
          <ShieldCheck className="h-4 w-4 text-brand-teal" />
          <span>Tenant-isolated architecture • Web Platform</span>
        </div>
      </aside>

      {/* Right Auth Content */}
      <main className="flex flex-1 items-center justify-center bg-surface-muted px-4 py-10 sm:px-6 lg:px-12">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
