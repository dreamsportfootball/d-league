import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { MatchStatus, type Match } from '../types';
import type { LeagueId } from '../types/season';
import type { SeasonTeam } from '../types/team';
import { formatTaipeiDateKey, formatTaipeiDateWithWeekday, formatTaipeiTime } from '../utils/dateFormat';
import { getMatchTeamKitPresentation } from '../config/teamKitAssets';

type Filters = { date: string; team: string };
const storageKey = 'dleague:matchday:2026-27:v1';

export const defaultMatchday = (matches: Match[], now = new Date()): string => {
  const today = formatTaipeiDateKey(now);
  const sorted = matches.slice().sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const next = sorted.find(m => m.status !== MatchStatus.FINISHED && formatTaipeiDateKey(m.timestamp) >= today)
    ?? sorted.slice().reverse().find(m => m.status !== MatchStatus.FINISHED)
    ?? sorted[sorted.length - 1];
  return next ? formatTaipeiDateKey(next.timestamp) : '';
};

interface Props {
  matches: Match[];
  teamMap: Record<string, SeasonTeam>;
  league: LeagueId | 'ALL';
  onClearLeague: () => void;
  onMatchClick: (id: string) => void;
}

const Kit = ({team, match, side}: {team: SeasonTeam; match: Match; side: 'home' | 'away'}) => {
  const kit = getMatchTeamKitPresentation(team, match.id, side);
  return <span className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-600">
    <span className="inline-block h-3.5 w-5 shrink-0 rounded-[2px] border border-neutral-300" style={kit.swatchStyle} aria-hidden="true" />
    {kit.variant === 'home' ? '主場' : '客場'}
  </span>;
};

const MatchdaySchedule = ({matches, teamMap, league, onClearLeague, onMatchClick}: Props) => {
  const dates = useMemo(() => [...new Set(matches.map(m => formatTaipeiDateKey(m.timestamp)).filter(Boolean))].sort(), [matches]);
  const [filters, setFilters] = useState<Filters>(() => {
    const initial: Filters = {date: defaultMatchday(matches), team: 'ALL'};
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (!raw) return initial;
      const saved = JSON.parse(raw) as Partial<Filters>;
      const team = saved.team && teamMap[saved.team] ? saved.team : 'ALL';
      return {date: saved.date && dates.includes(saved.date) ? saved.date : initial.date, team};
    } catch { return initial; }
  });
  const date = dates.includes(filters.date) ? filters.date : defaultMatchday(matches);
  const index = dates.indexOf(date);
  const day = useMemo(() => matches.filter(m => formatTaipeiDateKey(m.timestamp) === date).sort((a,b) => Date.parse(a.timestamp)-Date.parse(b.timestamp)), [date, matches]);
  const teams = useMemo(() => Object.values<SeasonTeam>(teamMap).filter(t => league === 'ALL' || t.leagueId === league).sort((a,b) => a.name.localeCompare(b.name, 'zh-TW')), [teamMap, league]);
  const team = teams.some(t => t.id === filters.team) ? filters.team : 'ALL';
  useEffect(() => {
    if (team !== filters.team) setFilters(f => ({...f, team}));
  }, [team, filters.team]);
  const visible = day.filter(m => (league === 'ALL' || m.league === league) && (team === 'ALL' || m.homeTeamId === team || m.awayTeamId === team));
  const commonVenue = useMemo(() => {
    const counts = new Map<string,number>();
    for (const m of day) if (m.venue) counts.set(m.venue, (counts.get(m.venue) ?? 0) + 1);
    return [...counts.entries()].sort((a,b) => b[1]-a[1])[0]?.[0] ?? '';
  }, [day]);
  useEffect(() => {try {sessionStorage.setItem(storageKey, JSON.stringify({...filters,date}));} catch { /* storage unavailable */ }}, [filters,date]);
  const changeDate = (next: string) => setFilters(f => ({...f,date:next}));
  const nav = 'dleague-motion-control flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-brand-black disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-brand-blue active:bg-neutral-100';
  return <section data-matchday-schedule aria-label="比賽日賽程" className="w-full min-w-0">
    <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1">
      <button type="button" aria-label="上一個比賽日" className={nav} disabled={index <= 0} onClick={() => changeDate(dates[index-1])}><ChevronLeft size={18}/></button>
      <label className="relative flex min-w-0 flex-1 items-center justify-center gap-2">
        <span className="sr-only">選擇比賽日</span>
        <CalendarDays size={16} className="pointer-events-none absolute left-2 text-brand-blue" aria-hidden="true" />
        <select aria-label="選擇比賽日" value={date} onChange={e => changeDate(e.target.value)} className="h-11 w-full min-w-0 appearance-none rounded-md bg-neutral-50 pl-8 pr-6 text-center text-[13px] font-bold text-brand-black focus-visible:outline-2 focus-visible:outline-brand-blue">
          {dates.map(d => <option key={d} value={d}>{formatTaipeiDateWithWeekday(d+'T12:00:00+08:00').replaceAll('.', '/')}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-2 text-neutral-500" aria-hidden="true" />
      </label>
      <button type="button" aria-label="下一個比賽日" className={nav} disabled={index < 0 || index >= dates.length-1} onClick={() => changeDate(dates[index+1])}><ChevronRight size={18}/></button>
    </div>
    <label className="relative my-2 flex min-h-11 items-center gap-3 text-xs font-bold text-neutral-600">
      <span className="shrink-0">球隊</span>
      <select aria-label="球隊" value={team} onChange={e => setFilters(f => ({...f,team:e.target.value}))} className="h-11 min-w-0 flex-1 appearance-none rounded-md border border-neutral-200 bg-white pl-3 pr-8 text-[13px] font-semibold text-brand-black focus-visible:outline-2 focus-visible:outline-brand-blue">
        <option value="ALL">全部球隊</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 text-neutral-500" aria-hidden="true" />
    </label>
    <div className="mb-2 flex min-w-0 items-start justify-between gap-2 border-b border-neutral-200 pb-3 pt-1">
      <div className="flex min-w-0 items-start gap-1.5 text-xs font-medium text-neutral-600"><MapPin size={14} className="mt-0.5 shrink-0"/><span>{commonVenue || '場地待公布'}</span></div>
      <span className="shrink-0 text-xs font-bold text-brand-black" aria-live="polite">{visible.length} 場</span>
    </div>
    {visible.length === 0 ? <div className="py-8 text-center text-sm text-neutral-600">本日沒有符合條件的比賽。<button type="button" onClick={() => {setFilters(f => ({...f, team:'ALL'})); onClearLeague();}} className="mx-auto mt-2 block min-h-11 font-bold text-brand-blue">清除球隊及級別篩選</button></div> :
      <div className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200">{visible.map(m => {
        const home = teamMap[m.homeTeamId], away = teamMap[m.awayTeamId];
        if (!home || !away) return null;
        const final = m.status === MatchStatus.FINISHED;
        const time = formatTaipeiTime(m.timestamp);
        const score = final && m.homeScore !== null && m.awayScore !== null ? m.homeScore+' - '+m.awayScore : 'VS';
        return <button type="button" key={m.id} data-analytics-event="match_open" data-analytics-label={m.id} data-matchday-row aria-label={home.name+' '+score+' '+away.name+' '+time} onClick={() => onMatchClick(m.id)} className="dleague-motion-match-row block w-full min-w-0 bg-white px-2.5 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-blue active:bg-neutral-50">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-bold text-neutral-500"><span className="tabular-nums">{time} · {m.league} 第 {m.round} 輪</span><span className={'flex items-center gap-1 '+(final?'text-brand-blue':'text-neutral-500')}>{final?'完賽':'未開賽'} <ChevronRight size={12} aria-hidden="true" /></span></div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_48px_minmax(0,1fr)] items-center gap-1.5">
            <div className="flex min-w-0 items-center justify-end gap-1.5"><div className="min-w-0 text-right"><div className="break-words text-[13px] font-bold leading-snug text-brand-black">{home.shortName || home.name}</div><Kit team={home} match={m} side="home"/></div><img src={home.logo} alt="" className="h-7 w-7 shrink-0 object-contain" loading="lazy"/></div>
            <span className="text-center font-display text-[17px] font-black tabular-nums text-brand-black">{score}</span>
            <div className="flex min-w-0 items-center gap-1.5"><img src={away.logo} alt="" className="h-7 w-7 shrink-0 object-contain" loading="lazy"/><div className="min-w-0"><div className="break-words text-[13px] font-bold leading-snug text-brand-black">{away.shortName || away.name}</div><Kit team={away} match={m} side="away"/></div></div>
          </div>
          {m.venue && m.venue!==commonVenue && <div className="mt-2 text-[11px] text-neutral-600">{m.venue}</div>}
          {m.administrativeNote && <div className="mt-2 text-[11px] font-medium text-amber-700">{m.administrativeNote}</div>}
        </button>;
      })}</div>}
  </section>;
};

export default MatchdaySchedule;
