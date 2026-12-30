import type { HTMLAttributes } from 'react';

export type BadgeVariant = 'navy' | 'blue' | 'teal' | 'amber' | 'neutral';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  navy: 'bg-brand-navy/10 text-brand-navy',
  blue: 'bg-brand-blue-soft text-brand-blue',
  teal: 'bg-brand-teal-soft text-teal-800',
  amber: 'bg-brand-amber-soft text-amber-800',
  neutral: 'bg-surface-subtle text-slate-700',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
