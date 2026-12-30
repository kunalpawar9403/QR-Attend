import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface SolutionCardProps {
  title: string;
  imageSrc: string;
  imageAlt: string;
  highlights: string[];
  ctaLabel?: string;
  ctaTo?: string;
}

export function SolutionCard({
  title,
  imageSrc,
  imageAlt,
  highlights,
  ctaLabel = 'Explore solution',
  ctaTo = '/register/organization',
}: SolutionCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="aspect-[16/10] w-full overflow-hidden bg-[#EEF3FF]">
        <img
          src={imageSrc}
          alt={imageAlt}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="text-lg font-bold text-brand-navy">{title}</h3>
          <ul className="mt-3 space-y-2">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-[#475569]">
                <Check className="h-4 w-4 shrink-0 text-brand-orange" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
          <Link
            to={ctaTo}
            className="text-sm font-semibold text-brand-navy transition-colors group-hover:text-brand-orange"
          >
            {ctaLabel}
          </Link>
          <Link
            to={ctaTo}
            aria-label={`${ctaLabel} for ${title}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-orange text-white shadow-sm transition-transform group-hover:translate-x-0.5 group-hover:bg-brand-orange-bright"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
