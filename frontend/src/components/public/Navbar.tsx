import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { QrAttendLogo } from './QrAttendLogo';
import { PrimaryButton } from './PrimaryButton';

interface NavLinkItem {
  label: string;
  sectionId: string;
  hasDropdown?: boolean;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Home', sectionId: 'home' },
  { label: 'Features', sectionId: 'features' },
  { label: 'How It Works', sectionId: 'how-it-works' },
  { label: 'Solutions', sectionId: 'solutions', hasDropdown: true },
  { label: 'About', sectionId: 'why-choose' },
  { label: 'Contact', sectionId: 'contact' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionClick = (sectionId: string) => {
    setActiveSection(sectionId);
    setMobileOpen(false);

    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }

    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <QrAttendLogo theme="light" />

        {/* Desktop Nav */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.sectionId && location.pathname === '/';
            return (
              <button
                key={item.sectionId}
                type="button"
                onClick={() => handleSectionClick(item.sectionId)}
                className={`relative inline-flex items-center gap-1 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange rounded ${
                  isActive
                    ? 'font-semibold text-brand-navy'
                    : 'text-[#475569] hover:text-brand-navy'
                }`}
              >
                <span>{item.label}</span>
                {item.hasDropdown ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : null}
                {isActive ? (
                  <span className="absolute inset-x-0 -bottom-[1.15rem] h-0.5 rounded-full bg-brand-orange" />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/login"
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-brand-navy transition-colors hover:border-brand-navy hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy"
          >
            Login
          </Link>
          <PrimaryButton
            size="sm"
            variant="orange"
            onClick={() => navigate('/register')}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            className="rounded-xl px-4 py-2"
          >
            Get Started
          </PrimaryButton>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] text-brand-navy transition-colors hover:bg-slate-50 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.sectionId && location.pathname === '/';
              return (
                <button
                  key={item.sectionId}
                  type="button"
                  onClick={() => handleSectionClick(item.sectionId)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#FFF3EB] font-semibold text-brand-orange'
                      : 'text-brand-navy hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hasDropdown ? <ChevronDown className="h-4 w-4 opacity-60" /> : null}
                </button>
              );
            })}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-4">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-brand-navy hover:bg-slate-50"
            >
              Login
            </Link>
            <Link
              to="/register"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-orange-bright"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
