import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface FAQItem {
  question: string;
  answer: string;
}

const DEFAULT_FAQS: FAQItem[] = [
  {
    question: 'What is QR Attend?',
    answer:
      'QR Attend is a multi-tenant web platform for managing employee and student attendance using secure static and rotating dynamic QR codes, with shift, timetable, leave, and reporting tools.',
  },
  {
    question: 'Is a mobile app required for QR scanning?',
    answer:
      'No mobile app installation is required. Employees and students scan QR codes directly from their desktop or mobile web browser camera, with a manual fallback if needed.',
  },
  {
    question: 'Can I use both static and dynamic QR codes?',
    answer:
      'Yes. You can print static QR codes for fixed entrances or display auto-rotating dynamic QR codes that refresh every 30–60 seconds to prevent photo-sharing and replay attacks.',
  },
  {
    question: 'How do employees register?',
    answer:
      'Organization administrators share a unique organization invitation code or join link. Employees and students submit a join request, which an admin approves before granting scanner access.',
  },
  {
    question: 'How can organizations manage attendance?',
    answer:
      'Organizations configure shifts, grace periods, holidays, and locations. Admins can view daily logs, approve manual correction requests, manage leaves, and export CSV, Excel, or PDF reports.',
  },
  {
    question: 'Is attendance information secure?',
    answer:
      'Yes. QR Attend enforces organization-level tenant isolation, role-based access control, server-side timestamps, one-time dynamic challenge consumption, and audit logging.',
  },
];

export function FAQAccordion({ items = DEFAULT_FAQS }: { items?: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.question}
            className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm transition-colors"
          >
            <button
              type="button"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-brand-navy transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-orange sm:text-base"
            >
              <span>{item.question}</span>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-brand-navy">
                {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              </span>
            </button>
            {isOpen ? (
              <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]/60 px-5 py-3.5 text-sm leading-relaxed text-[#475569]">
                {item.answer}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
