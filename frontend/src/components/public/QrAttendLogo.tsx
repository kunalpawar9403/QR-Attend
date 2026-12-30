import { QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';

interface QrAttendLogoProps {
  theme?: 'light' | 'dark';
  to?: string;
  size?: 'sm' | 'md';
}

export function QrAttendLogo({ theme = 'light', to = '/', size = 'md' }: QrAttendLogoProps) {
  const isDark = theme === 'dark';

  return (
    <Link
      to={to}
      aria-label="QR Attend Home"
      className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange rounded-lg"
    >
      <span
        className={`flex items-center justify-center rounded-xl ${
          size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
        } ${isDark ? 'bg-white/10 text-white' : 'bg-brand-navy text-white shadow-sm'}`}
      >
        <QrCode className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </span>
      <span className={`font-bold tracking-tight ${size === 'sm' ? 'text-lg' : 'text-xl'}`}>
        <span className={isDark ? 'text-white' : 'text-brand-navy'}>QR </span>
        <span className="text-brand-orange">Attend</span>
      </span>
    </Link>
  );
}
