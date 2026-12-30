import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Home,
  Play,
  QrCode,
  Shield,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { PrimaryButton } from './PrimaryButton';

const WEEKLY_BARS = [
  { day: 'Mon', orange: 52, navy: 40 },
  { day: 'Tue', orange: 78, navy: 64 },
  { day: 'Wed', orange: 50, navy: 74 },
  { day: 'Thu', orange: 64, navy: 86 },
  { day: 'Fri', orange: 94, navy: 92 },
  { day: 'Sat', orange: 76, navy: 66 },
  { day: 'Sun', orange: 72, navy: 62 },
];

export function HeroSection() {
  const navigate = useNavigate();

  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#EEF3FF]/65 to-white py-12 sm:py-16 lg:py-20"
    >
      {/* Background subtle wave & corner geometric shapes matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-brand-orange"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-12 h-28 w-28 rounded-full bg-[#14213D]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-20 hidden h-80 w-80 rounded-full bg-brand-orange sm:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 top-24 hidden h-72 w-72 rounded-full bg-[#0B1530] sm:block"
      />

      {/* Subtle dot-matrix accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[42%] top-10 hidden grid-cols-5 gap-2 opacity-25 lg:grid"
      >
        {Array.from({ length: 15 }).map((_, i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#14213D]" />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 right-8 hidden grid-cols-5 gap-2 opacity-25 lg:grid"
      >
        {Array.from({ length: 15 }).map((_, i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#14213D]" />
        ))}
      </div>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-orange/20 bg-[#FFF3EB] px-3.5 py-1.5 text-xs font-semibold text-brand-navy shadow-sm">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-orange text-white">
              <Zap className="h-3 w-3" />
            </span>
            <span>Smart Attendance Solution</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-brand-navy sm:text-5xl lg:text-[3.4rem] lg:leading-[1.12]">
            Smart Attendance.
            <br />
            Simple{' '}
            <span className="relative inline-block text-brand-orange">
              QR
              <svg
                aria-hidden="true"
                viewBox="0 0 88 12"
                fill="none"
                className="absolute -bottom-1.5 left-0 w-full text-brand-orange"
              >
                <path
                  d="M2 9.5C24 2.5 58 2 86 8.5"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            Scanning.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
            Manage employee and student attendance with secure QR technology. Track
            check-ins, manage shifts and access attendance reports from one platform.
          </p>

          {/* Pill CTA Buttons */}
          <div className="relative flex flex-col gap-3.5 pt-1 sm:flex-row sm:items-center">
            {/* Decorative orange burst lines next to primary CTA */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 36"
              fill="none"
              className="hidden h-8 w-5 text-brand-orange sm:block -mr-1.5"
            >
              <path
                d="M18 6L6 2M16 18H2M18 30L6 34"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>

            <PrimaryButton
              size="lg"
              variant="orange"
              onClick={() => navigate('/register')}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="rounded-full px-7 shadow-lg shadow-brand-orange/25"
            >
              Get Started Free
            </PrimaryButton>

            <PrimaryButton
              size="lg"
              variant="outline"
              onClick={scrollToFeatures}
              leftIcon={<Play className="h-4 w-4 fill-transparent text-brand-navy" />}
              className="rounded-full border-[#14213D]/30 px-7 hover:border-[#14213D]"
            >
              Explore Features
            </PrimaryButton>
          </div>

          {/* Bottom Trust Row */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs font-semibold text-brand-navy sm:text-sm">
            <div className="inline-flex items-center gap-2">
              <Shield className="h-4 w-4 text-brand-navy" />
              <span>Secure &amp; Reliable</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <Zap className="h-4 w-4 text-brand-orange" />
              <span>Real-Time Updates</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-navy" />
              <span>Multi-Tenant Organizations</span>
            </div>
          </div>
        </div>

        {/* Right Column: Browser Dashboard Preview + Floating QR Scanner Tablet */}
        <div className="relative lg:col-span-6">
          <div className="relative mx-auto max-w-xl pb-8 sm:pb-10 lg:pr-6">
            {/* Browser Dashboard Card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl transition-transform duration-300 lg:-rotate-1">
              {/* Top Browser Bar */}
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="rounded-full border border-[#E2E8F0] bg-white px-4 py-0.5 text-[11px] font-medium text-slate-500 shadow-sm">
                  app.qrattend.io/dashboard
                </span>
                <ShieldCheck className="h-4 w-4 text-brand-orange" />
              </div>

              {/* Dashboard Body */}
              <div className="grid grid-cols-12 bg-white">
                {/* Navy Sidebar */}
                <div className="hidden col-span-4 bg-[#14213D] p-3.5 text-white sm:block">
                  <div className="mb-5 flex items-center gap-1.5 text-xs font-bold">
                    <QrCode className="h-4 w-4 text-brand-orange" />
                    <span>
                      QR <span className="text-brand-orange">Attend</span>
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[11px] text-slate-300">
                    <div className="flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2 font-semibold text-brand-orange">
                      <Home className="h-3.5 w-3.5" />
                      <span>Dashboard</span>
                    </div>
                    <div className="flex items-center gap-2 px-2.5 py-1.5">
                      <Users className="h-3.5 w-3.5 opacity-75" />
                      <span>Employees</span>
                    </div>
                    <div className="flex items-center gap-2 px-2.5 py-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 opacity-75" />
                      <span>Attendance</span>
                    </div>
                    <div className="flex items-center gap-2 px-2.5 py-1.5">
                      <QrCode className="h-3.5 w-3.5 opacity-75" />
                      <span>QR Codes</span>
                    </div>
                    <div className="flex items-center gap-2 px-2.5 py-1.5">
                      <BarChart3 className="h-3.5 w-3.5 opacity-75" />
                      <span>Reports</span>
                    </div>
                  </div>
                </div>

                {/* Main Preview Area */}
                <div className="col-span-12 p-4 sm:col-span-8">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-brand-navy">Dashboard Preview</p>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-brand-navy">
                      Sample Layout
                      <ChevronDown className="h-3 w-3 text-slate-400" />
                    </span>
                  </div>

                  {/* 3 KPI Tiles */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-sm">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#FFF3EB] text-brand-orange">
                          <Users className="h-2.5 w-2.5" />
                        </span>
                        <span>Total Staff</span>
                      </div>
                      <p className="mt-1 text-base font-extrabold text-brand-navy">248</p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-sm">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        </span>
                        <span>Present</span>
                      </div>
                      <p className="mt-1 text-base font-extrabold text-brand-navy">232</p>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-sm">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#FFF3EB] text-brand-orange">
                          <AlertCircle className="h-2.5 w-2.5" />
                        </span>
                        <span>Absent</span>
                      </div>
                      <p className="mt-1 text-base font-extrabold text-brand-navy">16</p>
                    </div>
                  </div>

                  {/* Attendance Overview Paired Bar Chart */}
                  <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-3">
                    <p className="mb-2 text-[11px] font-bold text-brand-navy">
                      Attendance Overview
                    </p>
                    <div className="flex items-end gap-2">
                      {/* Y-axis labels */}
                      <div className="flex h-24 flex-col justify-between pb-4 text-[9px] font-medium text-slate-400">
                        <span>200</span>
                        <span>150</span>
                        <span>100</span>
                        <span>50</span>
                        <span>0</span>
                      </div>

                      {/* Bars */}
                      <div className="grid flex-1 grid-cols-7 gap-1.5">
                        {WEEKLY_BARS.map((bar) => (
                          <div key={bar.day} className="flex flex-col items-center gap-1">
                            <div className="flex h-20 w-full items-end justify-center gap-0.5">
                              <div
                                className="w-2 rounded-t bg-brand-orange"
                                style={{ height: `${bar.orange}%` }}
                              />
                              <div
                                className="w-2 rounded-t bg-[#14213D]"
                                style={{ height: `${bar.navy}%` }}
                              />
                            </div>
                            <span className="text-[9px] font-medium text-slate-500">
                              {bar.day}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Tablet QR Scanner Card */}
            <div className="relative mt-4 ml-auto w-48 sm:absolute sm:bottom-0 sm:right-0 sm:mt-0 sm:w-52">
              {/* Orange sparkle burst outside top-right */}
              <svg
                aria-hidden="true"
                viewBox="0 0 28 28"
                fill="none"
                className="absolute -right-5 -top-5 hidden h-7 w-7 text-brand-orange sm:block"
              >
                <path
                  d="M8 14L4 4M16 14L20 3M20 20L26 16"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>

              <div className="rounded-[1.4rem] border-[7px] border-[#14213D] bg-white p-3.5 text-center shadow-2xl">
                {/* Viewfinder brackets around QR */}
                <div className="relative mx-auto inline-flex p-2">
                  <span className="absolute left-0 top-0 h-3 w-3 rounded-tl border-l-2 border-t-2 border-brand-orange" />
                  <span className="absolute right-0 top-0 h-3 w-3 rounded-tr border-r-2 border-t-2 border-brand-orange" />
                  <span className="absolute bottom-0 left-0 h-3 w-3 rounded-bl border-b-2 border-l-2 border-brand-orange" />
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-br border-b-2 border-r-2 border-brand-orange" />

                  <QRCodeSVG
                    value="https://qrattend.app/scan/dynamic-challenge"
                    size={96}
                    fgColor="#14213D"
                    bgColor="#FFFFFF"
                  />
                </div>

                <div className="mt-2.5 flex justify-center">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16A34A] text-white shadow">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </div>

                <span className="mt-2 inline-block rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#166534]">
                  Attendance Marked!
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
