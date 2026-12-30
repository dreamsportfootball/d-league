import React, { useMemo } from 'react';
import type { Match } from '../types';
import { MatchStatus } from '../types';
import type { LeagueId } from '../types/season';
import type { SeasonTeam } from '../types/team';
import { formatTaipeiDate, formatTaipeiDateWithWeekday, formatTaipeiTime } from '../utils/dateFormat';
import AutoFitText from './AutoFitText';
import AnimatedScore from './AnimatedScore';

type LeagueFilter = LeagueId | 'ALL';
type FullScheduleVariant = 'default' | 'team';

interface FullScheduleProps {
  matches: Match[];
  teamMap: Record<string, SeasonTeam>;
  onMatchClick: (matchId: string) => void;
  leagueFilter: LeagueFilter;
  variant?: FullScheduleVariant;
}

const renderScore = (match: Match, compact = false) => {
  if (
    match.status === MatchStatus.FINISHED &&
    match.homeScore !== null &&
    match.awayScore !== null
  ) {
    return (
      <AnimatedScore
        identity={match.id}
        value={`${match.homeScore} - ${match.awayScore}`}
        className={compact
          ? 'font-display text-[18px] font-black leading-none tracking-tight text-brand-black tabular-nums'
          : 'font-display text-xl font-black tracking-tight text-brand-black tabular-nums md:text-2xl'}
      />
    );
  }

  return (
    <span
      className={compact
        ? 'font-display text-[10px] font-medium uppercase tracking-widest text-neutral-500'
        : 'font-display text-xs font-medium uppercase tracking-widest text-neutral-500'}
    >
      VS
    </span>
  );
};

const getMatchStatusLabel = (match: Match): string => {
  if (match.administrativeNote?.trim()) return match.administrativeNote.trim();
  return match.status === MatchStatus.FINISHED ? '比賽結束' : '尚未開賽';
};

const FullSchedule: React.FC<FullScheduleProps> = ({
  matches,
  teamMap,
  onMatchClick,
  leagueFilter,
  variant = 'default',
}) => {
  const filteredMatches = useMemo(() => {
    const filtered =
      leagueFilter === 'ALL'
        ? matches.slice()
        : matches.filter((match) => match.league === leagueFilter);

    return filtered.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
  }, [leagueFilter, matches]);

  let lastDateHeader = '';

  return (
    <div className="relative w-full">
      {filteredMatches.map((match, matchIndex) => {
        const homeTeam = teamMap[match.homeTeamId];
        const awayTeam = teamMap[match.awayTeamId];
        if (!homeTeam || !awayTeam) return null;

        const fullDateHeader = formatTaipeiDate(match.timestamp);
        const mobileDateHeader = formatTaipeiDateWithWeekday(match.timestamp).replaceAll('.', '/');
        const timeStr = formatTaipeiTime(match.timestamp);
        const isNewDate = fullDateHeader !== lastDateHeader;
        if (isNewDate) lastDateHeader = fullDateHeader;
        const isFinished = match.status === MatchStatus.FINISHED;
        const hasScore = isFinished && match.homeScore !== null && match.awayScore !== null;
        const statusLabel = getMatchStatusLabel(match);
        const accessibilityLabel = hasScore
          ? homeTeam.name + ' ' + match.homeScore + ' 比 ' + match.awayScore + ' ' + awayTeam.name + '，' + statusLabel
          : homeTeam.name + ' 對 ' + awayTeam.name + '，' + statusLabel + '，' + mobileDateHeader + ' ' + timeStr;
        const administrativeNote = match.administrativeNote?.trim();
        const teamRowBackground = matchIndex % 2 === 0 ? 'bg-white' : 'bg-neutral-50';

        return (
          <React.Fragment key={match.id}>
            {isNewDate && variant !== 'team' && (
              <>
                <div className="mt-4 flex items-center border-b border-neutral-100 pb-2 pt-1 md:hidden">
                  <span className="mr-2 h-3.5 w-[3px] bg-brand-accent" aria-hidden="true" />
                  <span className="font-display text-[13px] font-black tracking-[0.08em] text-brand-black">
                    {mobileDateHeader}
                  </span>
                </div>
                <div className="sticky top-16 z-30 mb-2 mt-8 hidden border-b border-neutral-100 bg-white/95 py-3 backdrop-blur-md md:block">
                  <div className="flex items-center">
                    <div className="mr-3 h-4 w-1 bg-brand-accent" />
                    <span className="font-display text-sm font-black uppercase tracking-[0.15em] text-brand-black">
                      {fullDateHeader}
                    </span>
                  </div>
                </div>
              </>
            )}

            {variant === 'team' ? (
              <>
                <button
                  type="button"
                  onClick={() => onMatchClick(match.id)}
                  data-analytics-event="match_open"
                  data-analytics-label={match.id}
                  aria-label={accessibilityLabel}
                  className={`dleague-motion-match-row w-full max-w-full overflow-hidden border-b border-neutral-100 px-1 py-2.5 text-left transition-colors active:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue md:hidden ${teamRowBackground}`}
                >
                  <div className="mb-2 flex min-w-0 items-center gap-2 leading-none">
                    <span className="whitespace-nowrap font-display text-[10px] font-semibold tracking-[0.02em] text-neutral-500">
                      {mobileDateHeader}
                    </span>
                    <span className="whitespace-nowrap text-[11px] font-medium tracking-wide text-neutral-600">
                      {timeStr} · {match.league} 第{match.round}輪
                    </span>
                  </div>

                  <div className="grid w-full min-w-0 max-w-full grid-cols-[minmax(0,1fr)_50px_minmax(0,1fr)] items-center gap-1">
                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_24px] items-center gap-1 overflow-hidden">
                      <div className="min-w-0 overflow-hidden text-right">
                        <AutoFitText
                          text={homeTeam.name}
                          maxFontSize={14}
                          minFontSize={11}
                          fitPadding={1}
                          className="font-bold text-brand-black"
                        />
                      </div>
                      <img
                        src={homeTeam.logo}
                        alt={homeTeam.name}
                        loading="lazy"
                        decoding="async"
                        className="h-6 w-6 shrink-0 object-contain"
                      />
                    </div>

                    <div className="flex min-w-[50px] items-center justify-center text-center">
                      {hasScore ? (
                        <AnimatedScore identity={match.id} value={`${match.homeScore} - ${match.awayScore}`} className="font-display text-[17px] font-black leading-none tracking-tight text-brand-black tabular-nums" />
                      ) : (
                        <span className="font-display text-[9px] font-medium uppercase tracking-[0.14em] text-neutral-500">
                          VS
                        </span>
                      )}
                    </div>

                    <div className="grid min-w-0 grid-cols-[24px_minmax(0,1fr)] items-center gap-1 overflow-hidden">
                      <img
                        src={awayTeam.logo}
                        alt={awayTeam.name}
                        loading="lazy"
                        decoding="async"
                        className="h-6 w-6 shrink-0 object-contain"
                      />
                      <div className="min-w-0 overflow-hidden text-left">
                        <AutoFitText
                          text={awayTeam.name}
                          maxFontSize={14}
                          minFontSize={11}
                          fitPadding={1}
                          className="font-bold text-brand-black"
                        />
                      </div>
                    </div>
                  </div>
                  {administrativeNote && (
                    <p className="mt-1 truncate text-[11px] font-semibold text-amber-700" title={administrativeNote}>
                      {administrativeNote}
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onMatchClick(match.id)}
                  data-analytics-event="match_open"
                  data-analytics-label={match.id}
                  aria-label={accessibilityLabel}
                  className={`dleague-motion-match-row group relative hidden w-full cursor-pointer items-center overflow-hidden border-b border-neutral-100 px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue md:grid md:grid-cols-[128px_minmax(0,1fr)_68px_minmax(0,1fr)_88px] md:hover:bg-neutral-100 ${teamRowBackground}`}
                >
                  <div className="absolute bottom-0 left-0 top-0 w-1 -translate-x-full bg-brand-blue transition-transform duration-300 group-hover:translate-x-0" />

                  <div className="flex min-w-0 flex-col items-start justify-center leading-none">
                    <span className="whitespace-nowrap font-display text-[11px] font-black tracking-[0.03em] text-neutral-500 transition-colors group-hover:text-brand-black">
                      {mobileDateHeader}
                    </span>
                    <span className="mt-1 whitespace-nowrap text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                      {timeStr} · {match.league} 第{match.round}輪
                    </span>
                  </div>

                  <div className="flex min-w-0 items-center justify-end gap-3 pr-3">
                    <div className="min-w-0 flex-1 text-right">
                      <AutoFitText
                        text={homeTeam.name}
                        maxFontSize={15}
                        minFontSize={9}
                        className="font-semibold text-brand-black"
                      />
                    </div>
                    <img
                      src={homeTeam.logo}
                      alt={homeTeam.name}
                      loading="lazy"
                      decoding="async"
                      className="h-8 w-8 shrink-0 object-contain"
                    />
                  </div>

                  <div className="flex min-w-[68px] justify-center">
                    {renderScore(match, true)}
                  </div>

                  <div className="flex min-w-0 items-center justify-start gap-3 pl-3">
                    <img
                      src={awayTeam.logo}
                      alt={awayTeam.name}
                      loading="lazy"
                      decoding="async"
                      className="h-8 w-8 shrink-0 object-contain"
                    />
                    <div className="min-w-0 flex-1 text-left">
                      <AutoFitText
                        text={awayTeam.name}
                        maxFontSize={15}
                        minFontSize={9}
                        className="font-semibold text-brand-black"
                      />
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col items-end justify-center text-right">
                    {administrativeNote && (
                      <span className="max-w-full truncate text-[9px] font-bold text-amber-700" title={administrativeNote}>
                        {administrativeNote}
                      </span>
                    )}
                    <span className={`${administrativeNote ? 'mt-1' : ''} text-[9px] font-bold uppercase tracking-widest text-brand-blue`}>
                      查看詳情 →
                    </span>
                  </div>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onMatchClick(match.id)}
                  data-analytics-event="match_open"
                  data-analytics-label={match.id}
                  aria-label={accessibilityLabel}
                  className="dleague-motion-match-row dleague-touch-target w-full max-w-full overflow-hidden border-b border-neutral-100 bg-white px-1 py-4 text-left transition-colors active:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue md:hidden"
                >
                  <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
                    <div className="flex min-w-0 shrink items-center gap-2.5">
                      <span className="shrink-0 font-display text-[12px] font-bold tabular-nums text-neutral-500">
                        {timeStr}
                      </span>
                      <span className="min-w-0 truncate text-[11px] font-bold tracking-[0.05em] text-neutral-600">
                        {match.league} 第{match.round}輪
                      </span>
                    </div>
                    <span
                      data-match-status={isFinished ? 'finished' : 'scheduled'}
                      className={`dl-ui-status shrink-0 ${isFinished ? 'dl-ui-status--finished' : 'dl-ui-status--scheduled'}`}
                    >
                      {isFinished ? '完賽' : '未開賽'}
                    </span>
                  </div>

                  <div className="grid w-full min-w-0 max-w-full grid-cols-[minmax(0,1fr)_50px_minmax(0,1fr)] items-center gap-1">
                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_24px] items-center gap-1 overflow-hidden">
                      <div className="min-w-0 overflow-hidden text-right">
                        <AutoFitText
                          text={homeTeam.name}
                          maxFontSize={16}
                          minFontSize={11}
                          fitPadding={1}
                          className="font-bold text-brand-black"
                        />
                      </div>
                      <img
                        src={homeTeam.logo}
                        alt={homeTeam.name}
                        loading="lazy"
                        decoding="async"
                        className="h-6 w-6 shrink-0 object-contain"
                      />
                    </div>

                    <div className="flex min-w-[50px] items-center justify-center text-center">
                      {hasScore ? (
                        <AnimatedScore identity={match.id} value={`${match.homeScore} - ${match.awayScore}`} className="font-display text-[19px] font-black leading-none tracking-tight text-brand-black tabular-nums" />
                      ) : (
                        <span className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                          VS
                        </span>
                      )}
                    </div>

                    <div className="grid min-w-0 grid-cols-[24px_minmax(0,1fr)] items-center gap-1 overflow-hidden">
                      <img
                        src={awayTeam.logo}
                        alt={awayTeam.name}
                        loading="lazy"
                        decoding="async"
                        className="h-6 w-6 shrink-0 object-contain"
                      />
                      <div className="min-w-0 overflow-hidden text-left">
                        <AutoFitText
                          text={awayTeam.name}
                          maxFontSize={16}
                          minFontSize={11}
                          fitPadding={1}
                          className="font-bold text-brand-black"
                        />
                      </div>
                    </div>
                  </div>
                  {administrativeNote && (
                    <p className="mt-2 break-words text-[11px] font-semibold text-amber-700">
                      {administrativeNote}
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onMatchClick(match.id)}
                  data-analytics-event="match_open"
                  data-analytics-label={match.id}
                  aria-label={accessibilityLabel}
                  className="dleague-motion-match-row group relative hidden w-full cursor-pointer flex-col items-center overflow-hidden border-b border-neutral-50 bg-white py-5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue md:flex md:flex-row md:hover:bg-neutral-50"
                >
                  <div className="absolute bottom-0 left-0 top-0 w-1 -translate-x-full bg-brand-blue transition-transform duration-300 md:group-hover:translate-x-0" />

                  <div className="flex w-full flex-col items-center md:flex-row">
                    <div className="mb-3 flex w-full shrink-0 items-center justify-between px-2 md:mb-0 md:w-32 md:flex-col md:items-start md:px-4">
                      <span className="font-display text-sm font-bold text-neutral-400 transition-colors group-hover:text-brand-black">
                        {timeStr}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                        {match.league} 第{match.round}輪
                      </span>
                    </div>

                    <div className="grid w-full flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-2 md:gap-6">
                      <div className="flex min-w-0 items-center justify-end space-x-2 md:space-x-4">
                        <div className="min-w-0 flex-1 text-right">
                          <AutoFitText
                            text={homeTeam.name}
                            maxFontSize={17}
                            minFontSize={9}
                            className="font-bold text-brand-black"
                          />
                        </div>
                        <img
                          src={homeTeam.logo}
                          alt={homeTeam.name}
                          loading="lazy"
                          decoding="async"
                          className="h-8 w-8 shrink-0 object-contain transition-transform duration-150 motion-safe:group-hover:scale-[1.04] md:h-10 md:w-10"
                        />
                      </div>

                      <div className="flex min-w-[50px] justify-center md:min-w-[80px]">
                        {renderScore(match)}
                      </div>

                      <div className="flex min-w-0 items-center justify-start space-x-2 md:space-x-4">
                        <img
                          src={awayTeam.logo}
                          alt={awayTeam.name}
                          loading="lazy"
                          decoding="async"
                          className="h-8 w-8 shrink-0 object-contain transition-transform duration-150 motion-safe:group-hover:scale-[1.04] md:h-10 md:w-10"
                        />
                        <div className="min-w-0 flex-1 text-left">
                          <AutoFitText
                            text={awayTeam.name}
                            maxFontSize={17}
                            minFontSize={9}
                            className="font-bold text-brand-black"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="hidden w-32 shrink-0 flex-col items-end pr-4 text-right md:flex">
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${isFinished ? 'text-brand-blue' : 'text-neutral-400'}`}>
                        {isFinished ? '查看比賽 →' : '查看賽程 →'}
                      </span>
                    </div>
                  </div>
                </button>
              </>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default FullSchedule;
