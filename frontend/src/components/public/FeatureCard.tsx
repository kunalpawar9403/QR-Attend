import type { LucideIcon } from 'lucide-react';

export interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <div className="group rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-brand-orange/40 hover:shadow-md">
      <div className="mb-3.5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3FF] text-brand-navy transition-colors group-hover:bg-brand-orange group-hover:text-white">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-bold text-brand-navy">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">{description}</p>
    </div>
  );
}
