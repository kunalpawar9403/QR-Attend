import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  QrCode,
  Quote,
  RefreshCw,
  Users,
} from 'lucide-react';
import { FAQAccordion } from '@/components/public/FAQAccordion';
import { FeatureCard } from '@/components/public/FeatureCard';
import { Footer } from '@/components/public/Footer';
import { HeroSection } from '@/components/public/HeroSection';
import { HowItWorks } from '@/components/public/HowItWorks';
import { Navbar } from '@/components/public/Navbar';
import { PrimaryButton } from '@/components/public/PrimaryButton';
import { QRComparison } from '@/components/public/QRComparison';
import { SolutionCard } from '@/components/public/SolutionCard';
import { usePageMeta } from '@/hooks/usePageMeta';

const FEATURES = [
  {
    icon: QrCode,
    title: 'QR-Based Attendance',
    description: 'Fast browser-based QR scanning with instant check-in and check-out.',
  },
  {
    icon: RefreshCw,
    title: 'Static and Dynamic QR',
    description: 'Use printable static codes or rotating 30–60s dynamic challenges.',
  },
  {
    icon: Users,
    title: 'Employee & Student Management',
    description: 'Maintain structured profiles, join approvals, and role permissions.',
  },
  {
    icon: Building2,
    title: 'Department & Class Management',
    description: 'Organize teams, departments, academic classes, sections, and batches.',
  },
  {
    icon: Clock,
    title: 'Shift & Timetable Management',
    description: 'Configure shifts, grace periods, late thresholds, and lecture schedules.',
  },
  {
    icon: CalendarCheck,
    title: 'Attendance History',
    description: 'Review daily logs, monthly calendars, and complete audit trails.',
  },
  {
    icon: FileCheck2,
    title: 'Leave Management',
    description: 'Streamline leave requests, holidays, and attendance correction approvals.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Reports',
    description: 'Export CSV, Excel, and PDF reports scoped to organization timezone.',
  },
];

const WHY_CHOOSE_BENEFITS = [
  'Reduce manual attendance',
  'Save time and effort',
  'Improve attendance accuracy',
  'Secure and reliable system',
  'Works for different organization types',
];

export function LandingPage() {
  const navigate = useNavigate();
  const location = useLocation();

  usePageMeta(
    'QR Attend — Smart Attendance. Simple QR Scanning.',
    'Manage employee and student attendance with secure static and dynamic QR technology. Track check-ins, manage shifts, and access attendance reports from one platform.'
  );

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen bg-white text-brand-navy">
      <Navbar />

      <main>
        <HeroSection />

        <HowItWorks />

        {/* Powerful Features */}
        <section id="features" className="bg-[#F8FAFC] py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 flex items-center gap-4">
              <span className="h-px w-8 bg-[#CBD5E1]" />
              <h2 className="text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
                Powerful Features
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <FeatureCard
                  key={feature.title}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Solutions for Every Need */}
        <section id="solutions" className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 flex items-center gap-4">
              <span className="h-px w-8 bg-[#CBD5E1]" />
              <h2 className="text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
                Solutions for Every Need
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <SolutionCard
                title="Corporate Offices"
                imageSrc="/assets/corporate-office.jpg"
                imageAlt="Modern corporate office building exterior"
                highlights={[
                  'Employee attendance tracking',
                  'Department management',
                  'Shift management',
                ]}
              />
              <SolutionCard
                title="Schools & Colleges"
                imageSrc="/assets/school-college.jpg"
                imageAlt="School and college campus building"
                highlights={[
                  'Student attendance',
                  'Teacher management',
                  'Class and section management',
                ]}
              />
              <SolutionCard
                title="Coaching Institutes"
                imageSrc="/assets/coaching-classroom.jpg"
                imageAlt="Coaching institute classroom with instructor and students"
                highlights={[
                  'Student attendance',
                  'Batch management',
                  'Lecture scheduling',
                ]}
              />
            </div>
          </div>
        </section>

        <QRComparison />

        {/* Why Choose QR Attend + Sample Testimonial */}
        <section id="why-choose" className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Why Choose List + Presenter */}
              <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-6 sm:grid-cols-12 sm:p-8 lg:col-span-7">
                <div className="space-y-5 sm:col-span-7">
                  <div className="flex items-center gap-3">
                    <span className="h-px w-6 bg-[#CBD5E1]" />
                    <h2 className="text-2xl font-extrabold tracking-tight text-brand-navy">
                      Why Choose QR Attend?
                    </h2>
                  </div>

                  <ul className="space-y-3">
                    {WHY_CHOOSE_BENEFITS.map((benefit) => (
                      <li
                        key={benefit}
                        className="flex items-center gap-3 text-sm font-medium text-brand-navy sm:text-base"
                      >
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex justify-center sm:col-span-5">
                  <img
                    src="/assets/why-choose-presenter.jpg"
                    alt="HR specialist recommending QR Attend"
                    className="h-56 w-auto rounded-xl object-contain"
                    loading="lazy"
                  />
                </div>
              </div>

              {/* Sample Testimonial Card */}
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-xl font-extrabold text-brand-navy">
                      What Our Users Say
                    </h2>
                    <span className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-[11px] font-semibold text-brand-navy">
                      Sample Testimonial
                    </span>
                  </div>

                  <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                    <Quote className="mb-2 h-6 w-6 text-brand-orange/60" />
                    <p className="text-sm leading-relaxed text-[#334155]">
                      &ldquo;QR Attend has made our attendance process so easy and accurate.
                      Dynamic QR check-ins eliminated manual spreadsheets across our
                      departments.&rdquo;
                    </p>
                    <div className="mt-4 flex items-center gap-3 border-t border-[#E2E8F0] pt-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-navy text-xs font-bold text-white">
                        PS
                      </div>
                      <div>
                        <p className="text-sm font-bold text-brand-navy">Priya Sharma</p>
                        <p className="text-xs text-[#64748B]">
                          HR Manager, Sample Enterprise Org
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ & Final CTA */}
        <section id="faq" className="bg-[#F8FAFC] py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="mb-5 text-2xl font-extrabold tracking-tight text-brand-navy">
                  Frequently Asked Questions
                </h2>
                <FAQAccordion />
              </div>

              {/* Final CTA Dark Navy Card */}
              <div className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-[#0B1530] p-8 text-white shadow-xl sm:p-10">
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-10 -right-10 h-36 w-36 rounded-full bg-brand-orange"
                  />
                  <div className="relative space-y-4">
                    <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                      Ready to Get Started?
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                      Join organizations using QR Attend for smart attendance management.
                    </p>
                    <div className="pt-2">
                      <PrimaryButton
                        size="lg"
                        variant="orange"
                        onClick={() => navigate('/register')}
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                      >
                        Create Your Account
                      </PrimaryButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
