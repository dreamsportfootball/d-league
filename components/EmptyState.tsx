import React from 'react';
import { ArrowLeft, ArrowRight, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  title: string;
  description: string;
  showRegistrationLink?: boolean;
  primaryAction?: {
    label: string;
    to: string;
  };
  primaryButton?: {
    label: string;
    onClick: () => void;
  };
  eyebrow?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  showRegistrationLink = false,
  primaryAction,
  primaryButton,
  eyebrow,
}) => (
  <div className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-10 text-center md:min-h-[360px] md:px-6 md:py-16">
    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-neutral-200">
      <ClipboardList className="h-6 w-6 text-brand-blue" aria-hidden="true" />
    </div>

    {eyebrow && (
      <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-neutral-500">{eyebrow}</p>
    )}

    <h2 className="font-display text-2xl font-black uppercase tracking-wide text-brand-black md:text-3xl">
      {title}
    </h2>

    <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-neutral-500 md:text-base">
      {description}
    </p>

    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      {!primaryAction && !primaryButton && (
        <Link
          to="/"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-bold text-brand-black transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
          返回首頁
        </Link>
      )}

      {primaryAction && (
        <Link
          to={primaryAction.to}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          {primaryAction.label}
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
        </Link>
      )}

      {primaryButton && (
        <button
          type="button"
          onClick={primaryButton.onClick}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          {primaryButton.label}
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {showRegistrationLink && !primaryAction && !primaryButton && (
        <Link
          to="/registration"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-black px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          查看報名詳情
        </Link>
      )}
    </div>
  </div>
);

export default EmptyState;
