import { ArrowRight, Building2, CheckCircle2, QrCode, ScanLine, Settings } from 'lucide-react';

const STEPS = [
  {
    number: 1,
    title: 'Register Your Organization',
    icon: Building2,
  },
  {
    number: 2,
    title: 'Set Up Users & Policies',
    icon: Settings,
  },
  {
    number: 3,
    title: 'Generate QR Codes',
    icon: QrCode,
  },
  {
    number: 4,
    title: 'Employees Scan QR',
    icon: ScanLine,
  },
  {
    number: 5,
    title: 'Attendance Recorded',
    icon: CheckCircle2,
    isSuccess: true,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-center justify-center gap-4">
          <span className="hidden h-px w-12 bg-[#E2E8F0] sm:block" />
          <h2 className="text-center text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
            How It Works
          </h2>
          <span className="hidden h-px w-12 bg-[#E2E8F0] sm:block" />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.number} className="relative flex flex-col items-center text-center">
                {/* Connecting Orange Arrow on Desktop */}
                {index < STEPS.length - 1 ? (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex absolute -right-3 top-9 z-10 items-center text-brand-orange"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </div>
                ) : null}

                {/* Circular Icon */}
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-full border shadow-sm transition-transform duration-200 hover:-translate-y-0.5 ${
                    step.isSuccess
                      ? 'border-[#16A34A]/20 bg-[#DCFCE7] text-[#16A34A]'
                      : 'border-[#E2E8F0] bg-[#FFF3EB] text-brand-navy'
                  }`}
                >
                  <Icon className="h-8 w-8" />
                </div>

                {/* Number Badge + Title */}
                <div className="mt-4 flex items-start gap-2 px-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-orange text-[11px] font-bold text-white">
                    {step.number}
                  </span>
                  <p className="text-left text-sm font-semibold leading-snug text-brand-navy">
                    {step.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
