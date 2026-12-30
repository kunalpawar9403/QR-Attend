import { Link } from 'react-router-dom';
import { Github, Globe, Linkedin, Mail } from 'lucide-react';
import { QrAttendLogo } from './QrAttendLogo';

interface FooterProps {
  onNavigateSection?: (sectionId: string) => void;
}

export function Footer({ onNavigateSection }: FooterProps) {
  const handleAnchor = (sectionId: string) => {
    if (onNavigateSection) {
      onNavigateSection(sectionId);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <footer id="contact" className="bg-[#0B1530] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <QrAttendLogo theme="dark" />
            <p className="max-w-xs text-sm leading-relaxed text-slate-400">
              Smart Attendance. Better Tomorrow. Secure static and dynamic QR attendance
              for organizations, schools, colleges, and coaching institutes.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('home')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('features')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('how-it-works')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('why-choose')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  About
                </button>
              </li>
            </ul>
          </div>

          {/* Solutions & Support */}
          <div>
            <h3 className="text-sm font-semibold text-white">Solutions &amp; Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('solutions')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  Corporate Offices
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('solutions')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  Schools &amp; Colleges
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('faq')}
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  Help Center &amp; FAQ
                </button>
              </li>
              <li>
                <Link
                  to="/register"
                  className="text-slate-400 transition-colors hover:text-brand-orange"
                >
                  Privacy Policy &amp; Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h3 className="text-sm font-semibold text-white">Follow Us</h3>
            <p className="mt-4 text-sm text-slate-400">
              Questions or enterprise onboarding? Reach us at{' '}
              <a
                href="mailto:support@qrattend.app"
                className="font-medium text-white underline decoration-brand-orange/60 underline-offset-4 hover:text-brand-orange"
              >
                support@qrattend.app
              </a>
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="#contact"
                aria-label="QR Attend LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition-colors hover:bg-brand-orange hover:text-white"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                aria-label="QR Attend GitHub"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition-colors hover:bg-brand-orange hover:text-white"
              >
                <Github className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                aria-label="QR Attend Website"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition-colors hover:bg-brand-orange hover:text-white"
              >
                <Globe className="h-4 w-4" />
              </a>
              <a
                href="mailto:support@qrattend.app"
                aria-label="Email QR Attend Support"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition-colors hover:bg-brand-orange hover:text-white"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} QR Attend. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#faq" className="hover:text-white">
              Privacy Policy
            </a>
            <a href="#faq" className="hover:text-white">
              Terms of Service
            </a>
            <a href="mailto:support@qrattend.app" className="hover:text-white">
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
