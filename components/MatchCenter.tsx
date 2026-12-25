import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getMatchTeamKitPresentation } from '../config/teamKitAssets';
import { useSeason } from '../hooks/useSeason';
import { useMatchDialogQuery } from '../hooks/useMatchDialogQuery';
import { MatchStatus, type Match } from '../types';
import type { SeasonTeam } from '../types/team';
import { formatTaipeiDateKey, formatTaipeiMonthDayWeekday, formatTaipeiTime } from '../utils/dateFormat';
import { getDefaultHomeMatchCenterFilter } from '../utils/homeMatchCenterDefault.mjs';
import AnimatedScore from './AnimatedScore';
import MatchDialog from './MatchDialog';
import Tabs from './Tabs';

type MatchCenterFilter = 'Upcoming' | 'Results';

// Only explicit user tab choices are persisted, scoped to the current Taipei
// calendar day and operating season. Older automatic choices are intentionally ignored.
const HOME_MATCH_CENTER_FILTER_STORAGE_KEY = 'dleague:home-match-center-manual-filter';

const readStoredFilter = (seasonId: string, todayKey: string): MatchCenterFilter | null => {
  try {
    const raw = window.sessionStorage.getItem(HOME_MATCH_CENTER_FILTER_STORAGE_KEY);
    if (!raw) return null;
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return null;
    if (!('filter' in saved) || !('seasonId' in saved) || !('dateKey' in saved)) return null;
    if (saved.seasonId !== seasonId || saved.dateKey !== todayKey) return null;
    return saved.filter === 'Upcoming' || saved.filter === 'Results' ? saved.filter : null;
  } catch {
    return null;
  }
};

const writeStoredFilter = (filter: MatchCenterFilter, seasonId: string, todayKey: string): void => {
  try {
    window.sessionStorage.setItem(
      HOME_MATCH_CENTER_FILTER_STORAGE_KEY,
      JSON.stringify({ filter, seasonId, dateKey: todayKey }),
    );
  } catch {
    // Session storage may be unavailable.
  }
};

interface MatchCardProps {
  match: Match;
  teamMap: Record<string, SeasonTeam>;
  onOpenMatch: (matchId: string) => void;
  mascotIndex: number;
}

const CHRISTMAS_MASCOTS = [
  { number: '7', jacket: '#b52e3f', detail: '#267754', arms: 'M15 17l-4 3-7 2m21-5 4 3 7 2', accent: 'M7 9l1-3M4 12l-2-1m31-2-1-3m4 6 2-1' },
  { number: '10', jacket: '#8bd4f3', detail: '#205275', arms: 'M15 18l-5-4-1-7m16 11 5-4 1-7', accent: 'M9 7V3m22 4V3' },
  { number: '5', jacket: '#fff2d0', detail: '#7a5a2e', arms: 'M15 18l-5-3-6 1m21 2 5-3 6 1', accent: 'M5 15l-2 1m32-1 2 1' },
] as const;

function ChristmasMatchMascot({ index }: { index: number }) {
  const mascot = CHRISTMAS_MASCOTS[index % CHRISTMAS_MASCOTS.length];
  return (
    <svg data-dl-season-mascot="" data-shirt={mascot.number} className="hidden shrink-0" width="34" height="27" viewBox="0 0 40 32" aria-hidden="true" focusable="false">
      <ellipse cx="20" cy="30" rx="11" ry="1.7" fill="#cae0ce" />
      <path d="m17 23-2 6m8-6 2 6" stroke="#203a2f" strokeWidth="3" strokeLinecap="round" />
      <path d={mascot.arms} stroke={mascot.detail} strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d={mascot.accent} stroke={index % 3 === 1 ? '#e3aa84' : mascot.detail} strokeWidth="1.25" strokeLinecap="round" fill="none" />
      <path d="M15 16h10l2 8c-4 3-10 3-14 0z" fill={mascot.jacket} stroke={mascot.detail} strokeWidth=".9" />
      {mascot.number === '10' && <path d="M17 17v8m6-8v8" stroke="white" strokeWidth="1.3" />}
      <g data-dl-jersey-badge="">
        <rect x="21.9" y="16.5" width="3.2" height="3.2" rx=".55" fill="#fff" stroke={mascot.detail} strokeWidth=".18" />
        <image href="https://cdn.store-assets.com/s/783745/f/16299215.png" x="22.1" y="16.7" width="2.8" height="2.8" preserveAspectRatio="xMidYMid meet" />
      </g>
      <circle cx="20" cy="12" r="5" fill="#f1ba93" />
      <g data-dl-costume="christmas">
        {mascot.number === '5' && <path d="M15.5 11q-2-3 1-3 1-3 3-1 2-3 4 0 3 0 2 4" fill="#35251e" />}
        <path d="M14.5 11q1-8 5.4-8.5 4.2-.4 6.1 6.8l-1.6 1.2z" fill={mascot.number === '5' ? '#98334a' : '#b52e3f'} />
        <path d="M15 10q4-1 10 0m-8 5.5q3 3.5 6 0" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        <circle cx="20" cy="2.5" r="1.5" fill="#fdf9ee" />
      </g>
      <g data-dl-costume="football" display="none">
        {mascot.number === '5' ? (
          <path d="M15 11q-2-2-.4-4 1-2 3-1.4 1-2.1 3.1-.9 2.5-1.1 3.5 1.2 2.1.5 1.2 4.7l-1.2-1.8q-4.5-2.4-9 1.2z" fill="#35251e" />
        ) : (
          <path d={mascot.number === '7' ? 'M15 12V8q1-4 5-4 4 0 5 4v3l-2-2-6 1z' : 'M15 12V9q0-5 5-5 5 0 5 5v3l-2-2-5-1z'} fill="#30251e" />
        )}
        <circle cx="18.2" cy="12" r=".45" fill="#332722" /><circle cx="21.8" cy="12" r=".45" fill="#332722" />
        <path d="M18.5 14.2q1.5 1.1 3 0" stroke="#995e48" strokeWidth=".6" fill="none" strokeLinecap="round" />
      </g>
      <text x="20" y="24.5" textAnchor="middle" fontSize="6.8" fontWeight="900" fill={mascot.number === '7' ? '#fff' : '#17392a'}>{mascot.number}</text>
      {mascot.number === '5' && <g data-dl-costume="christmas" fill="#35251e"><circle cx="16.5" cy="6.7" r="1.2" /><circle cx="18.1" cy="5.6" r="1.05" /><circle cx="22" cy="5.8" r="1" /></g>}
    </svg>
  );
}

const MatchCard: React.FC<MatchCardProps> = ({ match, teamMap, onOpenMatch, mascotIndex }) => {
  const homeTeam = teamMap[match.homeTeamId];
  const awayTeam = teamMap[match.awayTeamId];
  if (!homeTeam || !awayTeam) return null;
  const timeString = formatTaipeiTime(match.timestamp);
  const dateString = formatTaipeiMonthDayWeekday(match.timestamp);
  const isFinished = match.status === MatchStatus.FINISHED;
  const homeKit = getMatchTeamKitPresentation(homeTeam, match.id, 'home');
  const awayKit = getMatchTeamKitPresentation(awayTeam, match.id, 'away');

  return (
    <button
      type="button"
      onClick={() => onOpenMatch(match.id)}
      data-analytics-event="match_open"
      data-analytics-label={match.id}
      data-dl-season-score-card=""
      className="dleague-motion-match-card group relative mr-3 flex w-[85vw] shrink-0 snap-center cursor-pointer select-none flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white text-left shadow-sm transition-[border-color,box-shadow,background-color] duration-200 last:mr-0 hover:border-neutral-300 hover:shadow-md active:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 md:mr-4 md:w-80"
    >
      <div className="flex w-full min-w-0 shrink-0 items-center justify-between border-b border-neutral-100 bg-neutral-50 px-4 py-2">
        <div className="flex min-w-0 items-center">
          <span data-dl-season-score-meta="" className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-neutral-500 md:font-bold">
            {match.league} · 第{match.round}輪
          </span>
          <span data-dl-season-score-meta="" className="ml-2 truncate border-l border-neutral-200 pl-2 text-xs font-medium text-neutral-600 md:text-neutral-400">
            {dateString}
          </span>
        </div>
        <span data-dl-season-score-meta="" className="ml-2 shrink-0 text-xs font-extrabold text-neutral-600 md:font-bold md:text-neutral-400">
          {isFinished ? '完賽' : timeString}
        </span>
      </div>
      <div className="flex w-full min-w-0 flex-grow flex-col justify-center p-5">
        <div className="space-y-3">
          {[
            { team: homeTeam, score: match.homeScore },
            { team: awayTeam, score: match.awayScore },
          ].map(({ team, score }) => (
            <div key={team.id} className="grid w-full min-w-0 grid-cols-[2.5rem_minmax(0,1fr)_2rem] items-center gap-x-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                <img
                  src={team.logo}
                  alt={team.name}
                  className="h-8 w-8 object-contain drop-shadow-sm"
                />
              </div>
              <div className="min-w-0">
                <span data-dl-season-score-text="" className="block w-full break-words text-lg font-extrabold leading-snug tracking-tight text-brand-black md:font-bold">
                  {team.name}
                </span>
              </div>
              <div data-dl-season-score-value="" className="min-w-0 text-right">
                <AnimatedScore
                  identity={`${match.id}:${team.id}`}
                  value={isFinished ? score ?? '-' : '-'}
                  className={`font-display text-xl font-bold tabular-nums md:text-2xl ${
                    isFinished ? 'text-brand-black' : 'text-neutral-300'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex shrink-0 items-center justify-between border-t border-neutral-100 pt-3 text-xs">
          {!isFinished ? (
            <div data-dl-season-score-text="" className="flex min-w-0 items-center truncate font-medium text-neutral-600 md:text-neutral-400">
              <MapPin className="mr-1 h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{match.venue}</span>
            </div>
          ) : (
            <div data-dl-season-score-text="" className="flex w-full items-center justify-center font-bold text-brand-blue group-hover:underline">
              查看比賽 <ChevronRight className="ml-1 h-3 w-3" aria-hidden="true" />
            </div>
          )}
          <ChristmasMatchMascot index={mascotIndex} />
        </div>
      </div>
      <div className="flex h-1.5 w-full shrink-0" aria-hidden="true">
        <div className="w-1/2" style={homeKit.swatchStyle} />
        <div className="w-1/2" style={awayKit.swatchStyle} />
      </div>
    </button>
  );
};

const MatchCenter: React.FC = () => {
  const { activeSeason, seasonData } = useSeason();
  const validMatchIds = useMemo(
    () => new Set(seasonData.matches.map((match) => match.id)),
    [seasonData.matches],
  );
  const { matchId: selectedMatchId, selectMatch, closeMatch } = useMatchDialogQuery(validMatchIds);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const todayKey = formatTaipeiDateKey(new Date());
  const scheduledMatches = useMemo(
    () =>
      seasonData.matches
        .filter((match) => match.status === MatchStatus.SCHEDULED)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    [seasonData.matches],
  );
  const finishedMatches = useMemo(
    () =>
      seasonData.matches
        .filter((match) => match.status === MatchStatus.FINISHED)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [seasonData.matches],
  );

  const defaultFilter = useMemo<MatchCenterFilter>(
    () => getDefaultHomeMatchCenterFilter({
      todayKey,
      finishedDateKeys: finishedMatches.map((match) => formatTaipeiDateKey(match.timestamp)),
      hasUpcoming: scheduledMatches.length > 0,
    }),
    [todayKey, finishedMatches, scheduledMatches],
  );

  // Decide before first paint: returning visitors see the correct tab without
  // flashing the previous one. Preserve manual choices only for this Taipei day.
  const [filter, setFilter] = useState<MatchCenterFilter>(() => {
    const saved = readStoredFilter(activeSeason.id, todayKey);
    const savedHasData = saved === 'Results'
      ? finishedMatches.length > 0
      : saved === 'Upcoming'
        ? scheduledMatches.length > 0
        : false;
    return saved && savedHasData ? saved : defaultFilter;
  });

  useEffect(() => {
    const saved = readStoredFilter(activeSeason.id, todayKey);
    const savedHasData = saved === 'Results'
      ? finishedMatches.length > 0
      : saved === 'Upcoming'
        ? scheduledMatches.length > 0
        : false;
    setFilter(saved && savedHasData ? saved : defaultFilter);
  }, [activeSeason.id, defaultFilter, finishedMatches, scheduledMatches, todayKey]);

  const filteredMatches = useMemo(() => {
    const source = filter === 'Results' ? finishedMatches : scheduledMatches;
    if (source.length === 0) return [];
    const targetDate = formatTaipeiDateKey(source[0].timestamp);
    return source
      .filter((match) => formatTaipeiDateKey(match.timestamp) === targetDate)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [filter, finishedMatches, scheduledMatches]);

  const upcomingLabel =
    scheduledMatches.length > 0 &&
    formatTaipeiDateKey(scheduledMatches[0].timestamp) === todayKey
      ? '今日賽程'
      : '即將開賽';
  const scroll = (direction: 'left' | 'right') =>
    scrollContainerRef.current?.scrollBy({
      left: direction === 'left' ? -340 : 340,
      behavior: 'smooth',
    });
  const hasNoSeasonMatches = seasonData.matches.length === 0;
  const emptyStateTitle = hasNoSeasonMatches
    ? `${activeSeason.shortName} 賽程尚未公布`
    : filter === 'Results'
      ? '目前尚無完賽紀錄'
      : '目前沒有即將進行的賽事';

  return (
    <>
      <div className="bg-white py-6 md:py-8">
        <div className="container mx-auto px-4 md:px-6">
          <div className="mb-4 flex flex-col items-end justify-between md:mb-6 md:flex-row">
            <div className="w-full md:w-auto">
              <p className="mb-1 text-[11px] font-black uppercase tracking-[0.18em] text-neutral-600 md:text-[10px] md:text-neutral-400">
                {activeSeason.shortName} · MATCH CENTRE
              </p>
              <h2 className="mb-2 font-display text-3xl font-black uppercase tracking-tighter text-brand-black">
                賽事 <span className="text-brand-blue">中心</span>
              </h2>
              <div className="w-full border-b border-neutral-200 md:w-auto md:rounded-full md:border-0 md:bg-neutral-100 md:p-1 [&_[role=tablist]]:w-full [&_[role=tablist]]:gap-0 md:[&_[role=tablist]]:gap-2 [&_[role=tab]]:min-h-11 [&_[role=tab]]:flex-1 [&_[role=tab]]:rounded-none [&_[role=tab]]:border-b-2 [&_[role=tab]]:border-transparent [&_[role=tab]]:px-2 [&_[role=tab]]:py-2.5 [&_[role=tab]]:text-sm [&_[role=tab][aria-selected=true]]:font-black [&_[role=tab][aria-selected=false]]:font-medium [&_[aria-selected=true]]:border-brand-blue [&_[aria-selected=true]]:bg-transparent [&_[aria-selected=true]]:shadow-none md:[&_[role=tab]]:min-h-0 md:[&_[role=tab]]:flex-none md:[&_[role=tab]]:rounded-full md:[&_[role=tab]]:border-b-0 md:[&_[role=tab]]:px-4 md:[&_[role=tab]]:py-1.5 md:[&_[role=tab]]:text-xs md:[&_[role=tab]]:font-bold md:[&_[aria-selected=true]]:bg-white md:[&_[aria-selected=true]]:shadow-sm">
                <Tabs
                  options={['Results', 'Upcoming'] as const}
                  active={filter}
                  onChange={(nextFilter) => {
                    setFilter(nextFilter);
                    writeStoredFilter(nextFilter, activeSeason.id, todayKey);
                    scrollContainerRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
                  }}
                  getLabel={(value) => (value === 'Results' ? '最新賽果' : upcomingLabel)}
                  variant="compact"
                  ariaLabel="切換賽事中心內容"
                />
              </div>
            </div>
            <div className="mt-4 hidden items-center space-x-2 md:flex">
              <button
                type="button"
                onClick={() => scroll('left')}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                aria-label="向左捲動"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                aria-label="向右捲動"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to={`/schedule?season=${activeSeason.id}`}
                data-scroll-anchor-id={`home-full-schedule-${activeSeason.id}`}
                className="ml-4 flex min-h-11 items-center rounded-sm text-sm font-bold text-neutral-500 transition-colors hover:text-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                完整賽程 <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          {filteredMatches.length > 0 && (
            <div className="mb-3 flex items-center justify-between gap-3 px-0.5 text-xs font-bold text-neutral-600 md:hidden">
              <span className="min-w-0 truncate">
                {formatTaipeiMonthDayWeekday(filteredMatches[0].timestamp)} · {filteredMatches.length} 場比賽
              </span>
              {filteredMatches.length > 1 && (
                <span className="inline-flex shrink-0 items-center text-brand-blue">
                  左右滑動 <ChevronRight className="ml-0.5 h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
          )}
          <div className="group relative">
            <div
              ref={scrollContainerRef}
              className={`no-scrollbar -mx-4 flex snap-x snap-proximity items-stretch overflow-x-auto px-[7.5vw] pt-1 scroll-smooth md:mx-0 md:px-0 md:pb-6 ${
                filteredMatches.length > 0 ? 'pb-6' : 'pb-0'
              }`}
            >
              {filteredMatches.length > 0 ? (
                filteredMatches.map((match, index) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    teamMap={seasonData.teamMap}
                    onOpenMatch={selectMatch}
                    mascotIndex={index}
                  />
                ))
              ) : (
                <div className="flex w-full items-center gap-3 rounded-md border border-neutral-200 bg-neutral-50 px-4 py-5 md:flex-col md:justify-center md:gap-0 md:rounded-lg md:border-dashed md:px-0 md:py-12">
                  <CalendarDays className="h-6 w-6 shrink-0 text-neutral-300 md:mb-2 md:h-8 md:w-8" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-neutral-600 md:text-center md:font-medium md:text-neutral-400">
                      {emptyStateTitle}
                    </p>
                    {hasNoSeasonMatches && (
                      <p className="mt-1 text-xs leading-5 text-neutral-400 md:hidden">
                        公布後會在這裡顯示最新賽果與即將開賽
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-1 flex justify-end md:hidden">
            <Link
              to={`/schedule?season=${activeSeason.id}`}
              data-scroll-anchor-id={`home-full-schedule-mobile-${activeSeason.id}`}
              className="inline-flex min-h-11 items-center text-xs font-black text-brand-blue transition-colors hover:text-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
            >
              查看完整賽程
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {selectedMatchId && typeof document !== 'undefined' && createPortal(
        <MatchDialog
          matchId={selectedMatchId}
          mascotIndex={filteredMatches.some((item) => item.id === selectedMatchId)
            ? filteredMatches.findIndex((item) => item.id === selectedMatchId)
            : undefined}
          onClose={closeMatch}
          onSelectMatch={selectMatch}
        />,
        document.body,
      )}
    </>
  );
};

export default MatchCenter;
