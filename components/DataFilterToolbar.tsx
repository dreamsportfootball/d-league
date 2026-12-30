import React from 'react';
import { ChevronRight, Filter } from 'lucide-react';

interface DataFilterToolbarProps {
  primaryText: string;
  secondaryText?: string;
  onOpen: () => void;
  activeFilterCount?: number;
  buttonLabel?: string;
  ariaLabel?: string;
}

const formatDesktopLeagueText = (value: string): string =>
  value.replace(/\bL(\d+)\b/g, 'LEAGUE $1');

const DataFilterToolbar: React.FC<DataFilterToolbarProps> = ({
  primaryText,
  secondaryText,
  onOpen,
  activeFilterCount = 0,
  buttonLabel = '篩選',
  ariaLabel,
}) => {
  const desktopPrimaryText = formatDesktopLeagueText(primaryText);
  const hasDesktopLabel = desktopPrimaryText !== primaryText;

  return (
    <div className="mb-8 flex min-h-12 items-center justify-between gap-2.5 sm:gap-4">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <span className={`shrink-0 font-display text-sm font-black tracking-wide text-brand-black md:text-base ${hasDesktopLabel ? 'md:hidden' : ''}`}>
          {primaryText}
        </span>
        {hasDesktopLabel && (
          <span className="hidden shrink-0 font-display text-base font-black tracking-wide text-brand-black md:inline">
            {desktopPrimaryText}
          </span>
        )}
        {secondaryText && (
          <span className="min-w-0 text-[11px] font-semibold text-neutral-600 md:text-xs">
            {secondaryText}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onOpen}
        aria-label={ariaLabel ?? buttonLabel}
        className={`inline-flex min-h-11 shrink-0 items-center rounded-lg border border-neutral-200 bg-white px-3 text-sm font-bold transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 ${
          activeFilterCount > 0 ? 'border-brand-blue/25 text-brand-blue' : 'text-brand-black hover:text-brand-blue'
        }`}
      >
        <Filter className="mr-2 h-4 w-4" aria-hidden="true" />
        {buttonLabel}
        {activeFilterCount > 0 && (
          <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-blue/10 px-1 text-[11px] font-black tabular-nums" aria-label={`已套用 ${activeFilterCount} 項篩選`}>{activeFilterCount}</span>
        )}
        <ChevronRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default DataFilterToolbar;
