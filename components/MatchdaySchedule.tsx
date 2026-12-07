import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { MatchStatus, type Match } from '../types';
import type { LeagueId } from '../types/season';
import type { SeasonTeam } from '../types/team';
import { formatTaipeiDateKey, formatTaipeiDateWithWeekday, formatTaipeiTime } from '../utils/dateFormat';
import { getMatchTeamKitPresentation } from '../config/teamKitAssets';

type Filters = { date: string; league: LeagueId | 'ALL'; team: string };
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
  leagues: LeagueId[];
  onMatchClick: (id: string) => void;
}

const Kit = ({team, match, side}: {team: SeasonTeam; match: Match; side: 'home' | 'away'}) => {
  const kit = getMatchTeamKitPresentation(team, match.id, side);
  return <span className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-600">
    <span className="inline-block h-3.5 w-5 shrink-0 rounded-[2px] border border-neutral-300" style={kit.swatchStyle} aria-hidden="true" />
    {kit.variant === 'home' ? '主場' : '客場'}
  </span>;
};

const MatchdaySchedule: React.FC<Props> = ({matches, teamMap, leagues, onMatchClick}) => {
  const dates = useMemo(() => [...new Set(matches.map(m => formatTaipeiDateKey(m.timestamp)).filter(Boolean))].sort(), [matches]);
  const [filters, setFilters] = useState<Filters>(() => {
    const initial: Filters = {date: defaultMatchday(matches), league: 'ALL', team: 'ALL'};
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (!raw) return initial;
      const saved = JSON.parse(raw) as Partial<Filters>;
      const league = saved.league && leagues.includes(saved.league as LeagueId) ? saved.league : 'ALL';
      const team = saved.team && teamMap[saved.team] && (league === 'ALL' || teamMap[saved.team].leagueId === league) ? saved.team : 'ALL';
      return {date: saved.date && dates.includes(saved.date) ? saved.date : initial.date, league, team};
    } catch { return initial; }
  });
  const date = dates.includes(filters.date) ? filters.date : defaultMatchday(matches);
  const index = dates.indexOf(date);
  const day = useMemo(() => matches.filter(m => formatTaipeiDateKey(m.timestamp) === date).sort((a,b) => Date.parse(a.timestamp)-Date.parse(b.timestamp)), [date, matches]);
  const teams = useMemo(() => Object.values(teamMap).filter(t => filters.league === 'ALL' || t.leagueId === filters.league).sort((a,b) => a.name.localeCompare(b.name, 'zh-TW')), [teamMap, filters.league]);
  const visible = day.filter(m => (filters.league === 'ALL' || m.league === filters.league) && (filters.team === 'ALL' || m.homeTeamId === filters.team || m.awayTeamId === filters.team));
  const commonVenue = useMemo(() => {
    const counts = new Map<string,number>();
    for (const m of day) if (m.venue) counts.set(m.venue, (counts.get(m.venue) ?? 0) + 1);
    return [...counts.entries()].sort((a,b) => b[1]-a[1])[0]?.[0] ?? '';
  }, [day]);
  useEffect(() => {try {sessionStorage.setItem(storageKey, JSON.stringify({...filters,date}));} catch { /* storage unavailable */ }}, [filters,date]);
  const changeDate = (next: string) => setFilters(f => ({...f,date:next}));
  const changeLeague = (league: Filters['league']) => setFilters(f => ({...f,league,team: league !== 'ALL' && teamMap[f.team]?.leagueId !== league ? 'ALL' : f.team}));
  const nav = 'flex h-11 w-11 shrink-0 items-center justify-center border border-neutral-200 text-brand-black disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-brand-blue';
  return <section aria-label="比賽日賽程" className="w-full min-w-0">
    <div className="flex items-center gap-2">
      <button type="button" aria-label="上一個比賽日" className={nav} disabled={index <= 0} onClick={() => changeDate(dates[index-1])}><ChevronLeft size={18}/></button>
      <label className="min-w-0 flex-1">
        <span className="sr-only">選擇比賽日</span>
        <select value={date} onChange={e => changeDate(e.target.value)} className="h-11 w-full min-w-0 border border-neutral-200 bg-white px-2 text-center text-sm font-bold text-brand-black">
          {dates.map(d => <option key={d} value={d}>{formatTaipeiDateWithWeekday(d+'T12:00:00+08:00').replaceAll('.', '/')}</option>)}
        </select>
      </label>
      <button type="button" aria-label="下一個比賽日" className={nav} disabled={index < 0 || index >= dates.length-1} onClick={() => changeDate(dates[index+1])}><ChevronRight size={18}/></button>
    </div>
    <div className="mt-3 grid grid-cols-4 border-b border-neutral-200" aria-label="選擇聯賽">
      {(['ALL', ...leagues] as Filters['league'][]).map(l => <button type="button" key={l} aria-pressed={filters.league===l} onClick={() => changeLeague(l)} className={'min-h-11 border-b-2 text-sm font-black '+(filters.league===l?'border-brand-blue text-brand-blue':'border-transparent text-neutral-600')}>{l==='ALL'?'全部':l}</button>)}
    </div>
    <label className="my-3 flex min-h-11 items-center gap-3 text-xs font-bold text-neutral-600">
      <span className="shrink-0">球隊</span>
      <select aria-label="球隊" value={filters.team} onChange={e => setFilters(f => ({...f,team:e.target.value}))} className="h-11 min-w-0 flex-1 border border-neutral-200 bg-white px-2 text-sm text-brand-black">
        <option value="ALL">全部球隊</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </label>
    <div className="mb-2 flex min-w-0 items-start justify-between gap-2 border-b border-neutral-200 pb-3 pt-1">
      <div className="flex min-w-0 items-start gap-1.5 text-xs font-medium text-neutral-600"><MapPin size={14} className="mt-0.5 shrink-0"/><span>{commonVenue || '場地待公布'}</span></div>
      <span className="shrink-0 text-xs font-bold text-brand-black" aria-live="polite">{visible.length} 場</span>
    </div>
    {visible.length === 0 ? <div className="py-8 text-center text-sm text-neutral-600">本日沒有符合條件的比賽。<button type="button" onClick={() => setFilters(f => ({...f, league:'ALL', team:'ALL'}))} className="mx-auto mt-2 block min-h-11 font-bold text-brand-blue">清除球隊及級別篩選</button></div> :
      <div className="space-y-2">{visible.map(m => {
        const home = teamMap[m.homeTeamId], away = teamMap[m.awayTeamId];
        if (!home || !away) return null;
        const final = m.status === MatchStatus.FINISHED;
        const time = formatTaipeiTime(m.timestamp);
        const score = final && m.homeScore !== null && m.awayScore !== null ? m.homeScore+' - '+m.awayScore : 'VS';
        return <button type="button" key={m.id} data-analytics-event="match_open" data-analytics-label={m.id} aria-label={home.name+' '+score+' '+away.name+' '+time} onClick={() => onMatchClick(m.id)} className="block w-full min-w-0 border border-neutral-200 bg-white p-3 text-left focus-visible:outline-2 focus-visible:outline-brand-blue active:bg-neutral-50">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-bold text-neutral-500"><span className="tabular-nums">{time} · {m.league} 第 {m.round} 輪</span><span className={final?'text-brand-blue':'text-neutral-500'}>{final?'完賽':'未開賽'} ›</span></div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_48px_minmax(0,1fr)] items-center gap-1.5">
            <div className="flex min-w-0 items-center justify-end gap-1.5"><div className="min-w-0 text-right"><div className="break-words text-[13px] font-bold leading-tight text-brand-black">{home.shortName || home.name}</div><Kit team={home} match={m} side="home"/></div><img src={home.logo} alt="" className="h-8 w-8 shrink-0 object-contain" loading="lazy"/></div>
            <span className="text-center font-display text-[17px] font-black tabular-nums text-brand-black">{score}</span>
            <div className="flex min-w-0 items-center gap-1.5"><img src={away.logo} alt="" className="h-8 w-8 shrink-0 object-contain" loading="lazy"/><div className="min-w-0"><div className="break-words text-[13px] font-bold leading-tight text-brand-black">{away.shortName || away.name}</div><Kit team={away} match={m} side="away"/></div></div>
          </div>
          {m.venue && m.venue!==commonVenue && <div className="mt-2 text-[11px] text-neutral-600">{m.venue}</div>}
          {m.administrativeNote && <div className="mt-2 text-[11px] font-medium text-amber-700">{m.administrativeNote}</div>}
        </button>;
      })}</div>}
  </section>;
};

export default MatchdaySchedule;
