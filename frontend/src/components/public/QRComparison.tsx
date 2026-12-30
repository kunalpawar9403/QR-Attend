import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const STATIC_POINTS = [
  'Reusable organization or location QR',
  'Simple and reliable for fixed entry points',
  'Long-term printable signage support',
  'Ideal for reception desks and gates',
];

const DYNAMIC_POINTS = [
  'Short-lived rotating QR (30–60s)',
  'Server-side validation & atomic challenge',
  'Expiring attendance token per display',
  'Helps prevent QR reuse and replay attacks',
];

export function QRComparison() {
  return (
    <section className="bg-[#F8FAFC] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-center gap-4">
          <span className="h-px w-8 bg-[#CBD5E1]" />
          <h2 className="text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
            Static vs Dynamic QR
          </h2>
        </div>

        <div className="relative grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-10">
          {/* Center VS Badge */}
          <div
            aria-hidden="true"
            className="z-10 mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-orange text-sm font-extrabold text-white shadow-md lg:absolute lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2"
          >
            VS
          </div>

          {/* Static QR Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#EEF3FF]/60 p-4">
                <QRCodeSVG
                  value="https://qrattend.app/static/main-lobby"
                  size={84}
                  fgColor="#14213D"
                  bgColor="transparent"
                />
                <span className="mt-2 text-[11px] font-semibold text-brand-navy">
                  Fixed Location
                </span>
              </div>

              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Static QR</span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-brand-navy">
                  Reusable Location QR
                </h3>
                <p className="mt-1 text-sm text-[#64748B]">
                  Reliable, printable QR credentials bound to your organization and location.
                </p>
              </div>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-2.5 border-t border-[#E2E8F0] pt-5 sm:grid-cols-2">
              {STATIC_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm text-[#475569]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Dynamic QR Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative flex shrink-0 flex-col items-center justify-center rounded-2xl border border-brand-orange/30 bg-[#FFF3EB]/60 p-4">
                <QRCodeSVG
                  value="https://qrattend.app/dynamic/challenge-token"
                  size={84}
                  fgColor="#14213D"
                  bgColor="transparent"
                />
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-orange">
                  <RefreshCw className="h-3 w-3" />
                  <span>Auto-Rotating</span>
                </span>
              </div>

              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3EB] px-2.5 py-0.5 text-xs font-semibold text-brand-orange">
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Dynamic QR</span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-brand-navy">
                  Rotating Challenge QR
                </h3>
                <p className="mt-1 text-sm text-[#64748B]">
                  Cryptographic short-lived challenges validated and consumed atomically on the server.
                </p>
              </div>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-2.5 border-t border-[#E2E8F0] pt-5 sm:grid-cols-2">
              {DYNAMIC_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm text-[#475569]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
