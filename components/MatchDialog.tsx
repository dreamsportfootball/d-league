import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Newspaper,
  Share2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CURRENT_SEASON_ID } from '../config/siteConfig';
import { getMatchTeamKitPresentation } from '../config/teamKitAssets';
import { useSeason } from '../hooks/useSeason';
import { getTeamIdentity } from '../services/entityData';
import { assetUrl } from '../services/seasonDataJson';
import { MatchStatus } from '../types';
import type { SeasonTeam } from '../types/team';
import { formatTaipeiDateKey, formatTaipeiMonthDayWeekday, formatTaipeiTime } from '../utils/dateFormat';
import { buildMatchInfoText } from '../utils/matchInfoText';
import { downloadMatchCalendarEvent } from '../utils/matchCalendar';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { useModalScrollLock } from '../hooks/useModalScrollLock';
import { buildMatchPermalink } from '../utils/matchPermalink';
import AutoFitText from './AutoFitText';
import ActionFeedbackLabel from './ActionFeedbackLabel';
import AnimatedScore from './AnimatedScore';
import HeadToHead from './HeadToHead';
import MatchEvents from './MatchEvents';
import MatchVideoPlayer from './MatchVideoPlayer';

interface MatchDialogProps {
  matchId: string | null;
  onClose: () => void;
  onSelectMatch: (matchId: string) => void;
  navigationMatchIds?: readonly string[];
  mascotIndex?: number;
}

const copyText = async (value: string): Promise<void> => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const success = document.execCommand('copy');
  textarea.remove();
  if (!success) throw new Error('Clipboard operation failed');
};

const MatchDialog: React.FC<MatchDialogProps> = ({
  matchId,
  onClose,
  onSelectMatch,
  navigationMatchIds,
  mascotIndex,
}) => {
  const { activeSeason, seasonData } = useSeason();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [shareStatus, setShareStatus] = useActionFeedback();
  const [copyStatus, setCopyStatus] = useActionFeedback();

  const match = useMemo(
    () => seasonData.matches.find((item) => item.id === matchId) ?? null,
    [matchId, seasonData.matches],
  );

  const localIndex = mascotIndex ?? seasonData.matches.findIndex((item) => item.id === matchId);
  const christmasJersey = [7, 10, 5][Math.max(0, localIndex) % 3];
  const christmasJacket = christmasJersey === 7 ? '#b9324a' : christmasJersey === 10 ? '#8bd4f3' : '#fff2d0';
  const christmasTrim = christmasJersey === 7 ? '#276146' : christmasJersey === 10 ? '#246086' : '#7a5a2e';

  // Keep previous/next within the caller's explicit match set when supplied.
  // Homepage and schedule default to the entire active season.
  const chronologicalMatches = useMemo(() => {
    const allowedIds = navigationMatchIds ? new Set(navigationMatchIds) : null;
    return seasonData.matches
      .filter((item) => !allowedIds || allowedIds.has(item.id))
      .sort((a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        || a.id.localeCompare(b.id));
  }, [navigationMatchIds, seasonData.matches]);

  const currentIndex = match
    ? chronologicalMatches.findIndex((item) => item.id === match.id)
    : -1;
  const previousMatch = currentIndex > 0 ? chronologicalMatches[currentIndex - 1] : null;
  const nextMatch = currentIndex >= 0 && currentIndex < chronologicalMatches.length - 1
    ? chronologicalMatches[currentIndex + 1]
    : null;

  const isMatchOpen = match !== null;
  useModalScrollLock(isMatchOpen);

  // Prevent scroll chaining behind the match dialog without changing the
  // document's scroll position (schedule uses it for match URL navigation).
  // Safari needs an explicit non-passive touchmove guard in addition to
  // overflow:hidden; touches inside the dialog's scroll region stay usable.
  useLayoutEffect(() => {
    if (!isMatchOpen) return;

    let lastTouchY = 0;
    const handleTouchStart = (event: TouchEvent) => {
      lastTouchY = event.touches[0]?.clientY ?? 0;
    };
    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      const scrollable = event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-match-dialog-scroller]')
        : null;

      if (!touch || !scrollable || !dialogRef.current?.contains(scrollable)) {
        event.preventDefault();
        return;
      }

      const deltaY = lastTouchY - touch.clientY;
      lastTouchY = touch.clientY;
      const atTop = scrollable.scrollTop <= 0;
      const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1;
      if (scrollable.scrollHeight <= scrollable.clientHeight ||
          (deltaY < 0 && atTop) ||
          (deltaY > 0 && atBottom)) {
        event.preventDefault();
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isMatchOpen]);
  useEffect(() => {
    if (!match) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(
      () => closeButtonRef.current?.focus({ preventScroll: true }),
      0,
    );

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), iframe, video[controls], [tabindex]:not([tabindex="-1"])',
        ),
      ) as HTMLElement[];
      const enabledFocusable = focusable.filter((element) => !element.hasAttribute('disabled'));
      if (enabledFocusable.length === 0) return;
      const first = enabledFocusable[0];
      const last = enabledFocusable[enabledFocusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      const previousFocus = previousFocusRef.current;
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [match, onClose]);

  useEffect(() => {
    setShareStatus('IDLE');
    setCopyStatus('IDLE');
  }, [matchId]);

  if (!match) return null;

  const homeTeam = seasonData.teamMap[match.homeTeamId];
  const awayTeam = seasonData.teamMap[match.awayTeamId];
  if (!homeTeam || !awayTeam) return null;

  const { variant: homeKitVariant, asset: homeKitAsset } = getMatchTeamKitPresentation(homeTeam, match.id, 'home');
  const { variant: awayKitVariant, asset: awayKitAsset } = getMatchTeamKitPresentation(awayTeam, match.id, 'away');

  const lineup = seasonData.lineups[match.id];
  const homePlayers = lineup?.homePlayerIds
    .map((playerId) => seasonData.players.find((player) => player.id === playerId))
    .filter(Boolean)
    .sort((a, b) => (a?.number ?? 0) - (b?.number ?? 0));
  const awayPlayers = lineup?.awayPlayerIds
    .map((playerId) => seasonData.players.find((player) => player.id === playerId))
    .filter(Boolean)
    .sort((a, b) => (a?.number ?? 0) - (b?.number ?? 0));
  const matchDateKey = formatTaipeiDateKey(match.timestamp);
  // Current-season photo folders belong to individual matches; never substitute
  // the first album from another match on the same day. Historical seasons may
  // continue to use one shared album for the entire match day.
  const album = match.albumId
    ? seasonData.albums.find((item) => item.id === match.albumId)
    : activeSeason.id === CURRENT_SEASON_ID
      ? undefined
      : seasonData.albums.find((item) => item.date.replaceAll('/', '-') === matchDateKey);
  const report = match.reportArticleId
    ? seasonData.news.find((item) => item.id === match.reportArticleId)
    : undefined;
  const matchEvents = seasonData.matchEvents[match.id] ?? [];
  const displayDate = formatTaipeiMonthDayWeekday(match.timestamp);
  const time = formatTaipeiTime(match.timestamp);
  const isFinished = match.status === MatchStatus.FINISHED;
  const hasStarted = isFinished || new Date(match.timestamp).getTime() <= Date.now();
  const displayStatusLabel = isFinished ? '比賽結束' : hasStarted ? '已開賽' : '尚未開賽';
  const usesCurrentSeasonMedia = activeSeason.id === CURRENT_SEASON_ID;
  const matchPermalink = buildMatchPermalink(match.id);
  const matchInfoText = buildMatchInfoText({
    match,
    seasonShortName: activeSeason.shortName,
    homeTeamName: homeTeam.name,
    homeTeamShortName: homeTeam.shortName || homeTeam.name,
    awayTeamName: awayTeam.name,
    awayTeamShortName: awayTeam.shortName || awayTeam.name,
    events: matchEvents,
    detailUrl: matchPermalink,
  });
  const halfVideos = [
    { label: '上半場', url: match.videoUrls?.firstHalf, unavailableReason: match.videoUnavailableReasons?.firstHalf },
    { label: '下半場', url: match.videoUrls?.secondHalf, unavailableReason: match.videoUnavailableReasons?.secondHalf },
  ];
  const hasSplitVideo = halfVideos.some((item) => Boolean(item.url));

  const handleShare = async () => {
    const shareData = {
      title: `${homeTeam.name} vs ${awayTeam.name}｜${activeSeason.displayName}`,
      text: matchInfoText,
      url: matchPermalink,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus('SHARED');
        return;
      }
      await copyText(matchPermalink);
      setShareStatus('COPIED');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setShareStatus('FAILED');
    }
  };

  const handleCopyInfo = async () => {
    try {
      await copyText(matchInfoText);
      setCopyStatus('COPIED');
    } catch {
      setCopyStatus('FAILED');
    }
  };

  const renderTeamIdentity = (team: SeasonTeam) => {
    const content = (
      <>
        <img
          src={team.logo}
          alt={team.name}
          className="mb-3 h-[68px] w-[68px] object-contain sm:mb-4 sm:h-24 sm:w-24"
        />
        <div className="w-full min-w-0 text-center">
          <AutoFitText
            text={team.name}
            minFontSize={8}
            className="text-sm font-black text-brand-black transition-colors group-hover:text-brand-blue sm:text-base"
          />
        </div>
      </>
    );

    return (
      <Link
        to={`/teams/${getTeamIdentity(team)}?season=${activeSeason.id}`}
        className="group flex min-w-0 flex-col items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
      >
        {content}
      </Link>
    );
  };

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="關閉比賽詳情"
        data-match-dialog-backdrop
        className="dleague-motion-backdrop-enter absolute inset-0 bg-black/60"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        data-dl-season-dialog=""
        aria-labelledby="match-dialog-title"
        className="dleague-motion-dialog-enter relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[860px] flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_28px_80px_rgba(0,0,0,0.28)] ring-1 ring-black/5 sm:max-h-[92dvh] sm:rounded-[30px]"
      >
        <div data-dl-season-dialog-head="" className="relative shrink-0 bg-white px-5 pb-5 pt-6 sm:px-12 sm:pb-7 sm:pt-9">
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-black focus:outline-none focus:ring-2 focus:ring-brand-blue sm:right-5 sm:top-5"
            aria-label="關閉"
          >
            <X className="h-5 w-5" />
          </button>

          <svg key={match.id} data-dl-season-dialog-santa="" data-shirt={christmasJersey} className="hidden" width="44" height="40" viewBox="0 0 48 44" aria-hidden="true" focusable="false">
            <ellipse cx="24" cy="40" rx="11" ry="2" fill="#c4ddc8" />
            <g data-dl-season-dialog-pose={christmasJersey}>
              <path d={christmasJersey === 7 ? 'm20 29-5 9m12-9 5 9' : 'm20 29-1 9m8-9 1 9'} stroke="#214333" strokeWidth="3.5" strokeLinecap="round" />
              {christmasJersey === 10 ? (
                <>
                  <g data-dl-season-left="" style={{ transformOrigin: '17px 24px' }}>
                    <path d="m17 24-6-6-2-7" stroke={christmasTrim} strokeWidth="3.6" strokeLinecap="round" fill="none" />
                    <path d="M9 11V7" stroke="#b67048" strokeWidth="1.8" strokeLinecap="round" />
                  </g>
                  <g data-dl-season-right="" style={{ transformOrigin: '30px 24px' }}>
                    <path d="m30 24 6-6 2-7" stroke={christmasTrim} strokeWidth="3.6" strokeLinecap="round" fill="none" />
                    <path d="M38 11V7" stroke="#b67048" strokeWidth="1.8" strokeLinecap="round" />
                  </g>
                </>
              ) : (
                <>
                  <path data-dl-season-left="" style={{ transformOrigin: '17px 24px' }} d={christmasJersey === 7 ? 'm17 24-5 5-8 2' : 'm17 24-6-2H4'} stroke={christmasTrim} strokeWidth="3.6" strokeLinecap="round" fill="none" />
                  <path data-dl-season-right="" style={{ transformOrigin: '30px 24px' }} d={christmasJersey === 7 ? 'm30 24 6 5 8 2' : 'm30 24 6-2h8'} stroke={christmasTrim} strokeWidth="3.6" strokeLinecap="round" fill="none" />
                </>
              )}
              <path d="M17 22h13l2 9q-8 4-17 0z" fill={christmasJacket} stroke={christmasTrim} strokeWidth=".8" />
              {christmasJersey === 10 && <path d="M20 23v8m7-8v8" stroke="#fff" strokeWidth="1.2" />}
              <g data-dl-jersey-badge="">
                <rect x="26" y="22.3" width="3.6" height="3.6" rx=".65" fill="#fff" stroke={christmasTrim} strokeWidth=".2" />
                <image href="https://cdn.store-assets.com/s/783745/f/16299215.png" x="26.2" y="22.5" width="3.2" height="3.2" preserveAspectRatio="xMidYMid meet" />
              </g>
              <circle cx="24" cy="16" r="6" fill="#edb895" />
              <g data-dl-costume="christmas">
                <path d="M17 15q1-10 7-11 4-1 9 5l-4 5z" fill="#b9324a" />
                <path d="M17 14q7-2 13-1m-10 7q4 5 8-1" fill="none" stroke="#fffdf1" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="33" cy="9" r="2.2" fill="#fffdf1" />
                {christmasJersey === 5 && <g fill="#382820"><circle cx="17.8" cy="10.9" r="1.25" /><circle cx="19.5" cy="9.1" r="1.1" /><circle cx="21.2" cy="8.2" r="1.05" /></g>}
              </g>
              <g data-dl-costume="football" display="none">
                {christmasJersey === 5 ? (
                  <path d="M18 16q-3-3-1-5 1-3 4-2 1-3 4-1.5 3-1 4 2 3 1 1 5l-2-2q-5-3-10 3z" fill="#382820" />
                ) : (
                  <path d={christmasJersey === 7 ? 'M18 16v-5q1-5 6-5 5 0 6 5v4l-3-2-7 1z' : 'M18 16v-5q0-5 6-5 6 0 6 5v5l-2-3-7-2z'} fill="#2f251f" />
                )}
                <circle cx="21.8" cy="16" r=".55" fill="#332722" /><circle cx="26.2" cy="16" r=".55" fill="#332722" />
                <path d="M22.2 18.7q1.8 1.6 3.6 0" fill="none" stroke="#995e48" strokeWidth=".75" strokeLinecap="round" />
              </g>
              <text x="23.7" y="30.8" textAnchor="middle" fontSize="7" fontWeight="900" fill={christmasJersey === 7 ? '#fff' : '#17392a'}>{christmasJersey}</text>
            </g>
            <path d="m43 14 1 3 3 1-3 1-1 3-1-3-3-1 3-1zM4 16l.7 2.3 2.3.7-2.3.7L4 22l-.7-2.3L1 19l2.3-.7z" fill="#7c8e51" />
          </svg>

          <div data-dl-season-dialog-meta="" className="mb-6 text-center sm:mb-8">
            <p className="text-[13px] font-black tracking-[0.08em] text-brand-blue sm:text-sm">
              {match.league}・第 {match.round} 輪
            </p>
            <p className="mt-2 text-[11px] font-medium text-neutral-400 sm:text-xs">
              {displayDate}・{time}
            </p>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-10">
            {renderTeamIdentity(homeTeam)}

            <div className="flex min-w-[104px] flex-col items-center sm:min-w-[170px]">
              <div
                id="match-dialog-title"
                className="relative flex items-center justify-center gap-[0.16em] font-display text-[48px] font-black leading-none tabular-nums tracking-[-0.04em] text-brand-black sm:text-[76px]"
                aria-label={isFinished
                  ? `${homeTeam.name} ${match.homeScore ?? '-'} 比 ${match.awayScore ?? '-'} ${awayTeam.name}`
                  : `${homeTeam.name} 對 ${awayTeam.name}`}
              >
                {(homeKitAsset || awayKitAsset) && (
                  <span
                    className="pointer-events-none absolute bottom-full left-1/2 mb-0.5 flex -translate-x-1/2 items-end justify-center gap-1.5 sm:mb-1 sm:gap-2"
                    aria-hidden="true"
                  >
                    {homeKitAsset && (
                      <img
                        src={assetUrl(homeKitAsset)}
                        alt=""
                        title={`${homeTeam.name} ${homeKitVariant === 'home' ? '主場' : '客場'}球衣`}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        onError={(event) => { event.currentTarget.hidden = true; }}
                        className="h-7 w-6 shrink-0 object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)] sm:h-9 sm:w-8"
                      />
                    )}
                    {awayKitAsset && (
                      <img
                        src={assetUrl(awayKitAsset)}
                        alt=""
                        title={`${awayTeam.name} ${awayKitVariant === 'home' ? '主場' : '客場'}球衣`}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        onError={(event) => { event.currentTarget.hidden = true; }}
                        className="h-7 w-6 shrink-0 object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)] sm:h-9 sm:w-8"
                      />
                    )}
                  </span>
                )}
                {isFinished ? (
                  <>
                    <AnimatedScore identity={`${match.id}:home`} value={match.homeScore ?? '-'} />
                    <span aria-hidden="true">-</span>
                    <AnimatedScore identity={`${match.id}:away`} value={match.awayScore ?? '-'} />
                  </>
                ) : 'VS'}
              </div>
              <span className="mt-2 text-[10px] font-black tracking-[0.12em] text-neutral-400 sm:mt-3 sm:text-[11px]">
                {displayStatusLabel}
              </span>
            </div>

            {renderTeamIdentity(awayTeam)}
          </div>

          <div className="mx-auto mt-7 grid w-full max-w-sm grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:w-auto sm:max-w-none sm:justify-center">
            <button
              type="button"
              onClick={handleCopyInfo}
              data-analytics-event="match_info_copy"
              data-analytics-label={match.id}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-200 bg-white px-4 text-[13px] font-bold text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-brand-black active:bg-neutral-100 sm:min-h-9 sm:px-5 sm:text-xs"
            >
              <ActionFeedbackLabel status={copyStatus} icon={<Copy className="h-3.5 w-3.5" />}
                idleText="複製比賽資訊" copiedText="已複製" failedText="複製失敗" />
            </button>
            <button
              type="button"
              onClick={handleShare}
              data-analytics-event="match_share"
              data-analytics-label={match.id}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-brand-blue/20 bg-brand-blue/[0.06] px-4 text-[13px] font-bold text-brand-blue transition-colors hover:border-brand-blue/30 hover:bg-brand-blue/[0.1] active:bg-brand-blue/[0.14] sm:min-h-9 sm:px-5 sm:text-xs"
            >
              <ActionFeedbackLabel status={shareStatus} icon={<Share2 className="h-3.5 w-3.5" />}
                idleText="分享比賽" copiedText="連結已複製" sharedText="已分享" failedText="無法分享" />
            </button>
            {!isFinished && !hasStarted && (
              <button
                type="button"
                onClick={() => downloadMatchCalendarEvent(match, homeTeam.name, awayTeam.name, matchPermalink)}
                data-analytics-event="match_calendar_export"
                data-analytics-label={match.id}
                className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-[13px] font-bold text-neutral-600 transition-colors hover:border-brand-blue hover:text-brand-blue active:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-blue sm:min-h-9 sm:text-xs"
                aria-label="下載這場比賽的行事曆檔案"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                加入行事曆
              </button>
            )}
          </div>

          {match.administrativeNote && (
            <p className="mx-auto mt-5 max-w-xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-bold leading-5 text-amber-800">
              {match.administrativeNote}
            </p>
          )}
        </div>

        <div data-match-dialog-scroller className="flex-1 overflow-y-auto overscroll-contain bg-white">
          <section className="border-b border-neutral-100 px-5 pb-8 pt-2 sm:px-12 sm:pb-10 sm:pt-3">
            <div className="flex items-center justify-center gap-4" aria-hidden="true">
              <span className="h-px w-9 bg-neutral-200 sm:w-12" />
              <h3 className="text-[11px] font-black tracking-[0.12em] text-neutral-400">比賽事件</h3>
              <span className="h-px w-9 bg-neutral-200 sm:w-12" />
            </div>
            <MatchEvents matchId={match.id} />
            <p className="mt-8 text-center text-[10px] font-bold tracking-[0.12em] text-neutral-400 sm:mt-10">
              D LEAGUE 官方賽事紀錄
            </p>
          </section>

          {usesCurrentSeasonMedia && hasStarted ? (
            <section className="border-b border-neutral-100 px-5 py-7 sm:px-12 sm:py-9" aria-labelledby="match-media-title">
              <div className="mb-5 flex items-center">
                <Video className="mr-2 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
                <h3 id="match-media-title" className="text-xs font-black tracking-[0.12em] text-neutral-500">
                  比賽影片
                </h3>
              </div>

              <div className="divide-y divide-neutral-100 border-y border-neutral-100">
                {halfVideos.map(({ label, url, unavailableReason }) => url ? (
                  <MatchVideoPlayer key={label} label={label} url={url} sourceNote={label === '上半場' ? match.videoSourceNote : undefined} />
                ) : (
                  <div key={label} className="flex min-h-12 items-center justify-between gap-4 py-3 text-sm font-bold text-neutral-500">
                    <span>{label}</span>
                    <span className="min-w-0 text-right text-xs font-medium text-neutral-400">{unavailableReason ?? '影片整理中'}</span>
                  </div>
                ))}
                {match.videoUrl && !hasSplitVideo && (
                  <MatchVideoPlayer label="完整比賽" url={match.videoUrl} />
                )}
              </div>

              <div className="mt-7 flex items-center">
                <ImageIcon className="mr-2 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
                <h3 className="text-xs font-black tracking-[0.12em] text-neutral-500">比賽照片</h3>
              </div>
              <div className="mt-3 border-y border-neutral-100">
                {album ? (
                  <a
                    href={album.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-match-photo-link
                    className="group flex min-h-24 items-center gap-3 py-3 text-brand-black transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 sm:gap-4"
                  >
                    <img
                      src={album.thumbnail ?? album.cover}
                      alt=""
                      loading="lazy"
                      data-match-photo-cover
                      className="h-[72px] w-24 shrink-0 bg-neutral-100 object-cover sm:h-20 sm:w-32"
                    />
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-2">
                      <span className="line-clamp-2 text-sm font-bold leading-5">
                        {album.title || '比賽相簿'}
                      </span>
                      <span className="inline-flex items-center text-xs font-bold text-brand-blue group-hover:text-blue-800">
                        查看照片 <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </span>
                  </a>
                ) : (
                  <div className="flex min-h-12 items-center justify-between gap-4 py-3 text-sm font-bold text-neutral-500">
                    <span>比賽照片</span>
                    <span className="shrink-0 text-xs font-medium text-neutral-400">照片整理中</span>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <HeadToHead homeTeam={homeTeam} awayTeam={awayTeam} />
          )}

          {lineup && (
            <section className="border-b border-neutral-100 px-5 py-7 sm:px-8">
              <div className="mb-5 flex items-center">
                <Users className="mr-2 h-4 w-4 text-brand-blue" aria-hidden="true" />
                <h3 className="text-xs font-black tracking-[0.12em] text-neutral-500">出賽名單</h3>
              </div>
              <div className="grid gap-8 sm:grid-cols-2">
                {[
                  { team: homeTeam, players: homePlayers ?? [] },
                  { team: awayTeam, players: awayPlayers ?? [] },
                ].map(({ team: lineupTeam, players: lineupPlayers }) => (
                  <div key={lineupTeam.id}>
                    <div className="mb-3 flex items-center border-b border-neutral-100 pb-2">
                      <img src={lineupTeam.logo} alt="" className="mr-2 h-6 w-6 shrink-0 object-contain" />
                      <div className="min-w-0 flex-1">
                        <AutoFitText text={lineupTeam.name} maxFontSize={14} minFontSize={7} className="font-black text-brand-black" />
                      </div>
                    </div>
                    {lineupPlayers.length > 0 ? (
                      <div className="space-y-2">
                        {lineupPlayers.map((player) => player && (
                          <div key={player.id} className="grid grid-cols-[2rem_1fr] text-sm">
                            <span className="font-display font-black tabular-nums text-brand-blue">{player.number}</span>
                            <span className="font-bold text-neutral-700">{player.name}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-neutral-400">名單尚未公布</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {report && (
            <section className="border-b border-neutral-100 px-5 py-7 sm:px-8">
              <h3 className="mb-4 text-xs font-black tracking-[0.12em] text-neutral-500">相關內容</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <Link
                  to={`/news/${report.id}?season=${activeSeason.id}`}
                  className="flex min-h-12 items-center justify-between rounded-lg border border-neutral-200 px-4 text-sm font-bold text-brand-black transition-colors hover:border-brand-blue hover:text-brand-blue"
                >
                  <span className="flex items-center"><Newspaper className="mr-2 h-4 w-4" />賽事戰報</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          )}
        </div>

        <div data-dl-season-dialog-foot="" className="grid shrink-0 grid-cols-2 border-t border-neutral-100 bg-neutral-50">
          <button
            type="button"
            disabled={!previousMatch}
            onClick={() => previousMatch && onSelectMatch(previousMatch.id)}
            className="flex min-h-14 items-center justify-start border-r border-neutral-100 px-5 text-left text-xs font-bold text-neutral-500 transition-colors hover:bg-white hover:text-brand-black disabled:cursor-not-allowed disabled:opacity-30 sm:px-8"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            上一場
          </button>
          <button
            type="button"
            disabled={!nextMatch}
            onClick={() => nextMatch && onSelectMatch(nextMatch.id)}
            className="flex min-h-14 items-center justify-end px-5 text-right text-xs font-bold text-neutral-500 transition-colors hover:bg-white hover:text-brand-black disabled:cursor-not-allowed disabled:opacity-30 sm:px-8"
          >
            下一場
            <ChevronRight className="ml-2 h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MatchDialog;
