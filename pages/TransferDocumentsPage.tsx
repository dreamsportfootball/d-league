import React, { useEffect, useState } from 'react';
import { FileText, ExternalLink, ChevronDown, Download, MessageCircle, UserPlus, UserMinus, ArrowLeftRight, Copy, Check } from 'lucide-react';
import { getSeasonConfig } from '../config/seasons';
import { D_LEAGUE_EMAIL, D_LEAGUE_EMAIL_URL } from '../config/siteConfig';

const files: {title: string; format: string; description: string; url: string | null}[] = [
  {title:'季中新增球員資料',format:'Excel',description:'新增尚未登錄於其他 D LEAGUE 球隊的球員。',url:`${import.meta.env.BASE_URL}documents/new-player-registration.xlsx`},
  {title:'球員轉會三方同意書',format:'PDF',description:'跨隊轉會時，由球員及雙方球隊領隊簽署。',url:`${import.meta.env.BASE_URL}documents/transfer-consent.pdf`},
];
const procedures = [
  ['01','新增球員','適用於未登錄其他球隊的球員。由領隊填寫名冊，附上清晰近照及完整資料提交主辦。'],
  ['02','刪除球員','領隊 LINE 私訊主辦，提供球員姓名及背號，無須填寫表單。'],
  ['03','跨隊轉會','球員與雙方領隊簽署同意書，由轉入球隊領隊提交，並 LINE 告知新背號。'],
];
const rules = [
  {title:'球員登錄資格',items:[
    '異動後每隊須維持 12–20 名球員，每位球員僅能登錄於一支 D LEAGUE 球隊。',
    '以 2026/11/01 為年齡基準：年滿 15 歲可登錄各級別；年滿 14 歲但未滿 15 歲者，經教練推薦及主辦審核後僅得登錄 L3；未滿 14 歲不得登錄。',
    '未滿 18 歲球員須繳交未成年球員參賽家長同意書。',
    '仍登錄於台灣企業甲級足球聯賽參賽球隊，或仍處於職業足球球隊有效合約期間的球員，不具登錄及出賽資格。',
    '登錄資料須包含姓名、出生日期、清晰近照、固定背號及其他指定資料。背號限 1–99，同隊不得重複；變更背號須事先經主辦確認，其他資料異動亦須通知主辦。'
  ]},
  {title:'申請及生效規定',items:[
    '申請須於指定期間內完整提交資料，資料不完整視為尚未完成申請。',
    '轉會生效前仍可代表原球隊出賽；生效後不得再代表原球隊。未經主辦核准，不得代表新球隊出賽。',
    '補賽或調整賽程如落於轉會期間，生效前依原名單出賽，生效後依異動後名單出賽。',
    '原有紅黃牌、停賽及紀律紀錄不因轉會、更改背號或名單異動而消除。',
    '同級別轉會的有效進球合併計算；跨級別轉會則分開計算，原級別有效進球仍保留。'
  ]},
  {title:'轉會窗以外的特殊補登',items:[
    '非轉會期間不得任意新增、更換或借用其他球隊球員。',
    '如因重大傷病或其他特殊原因需補登，須檢附相關資料向主辦申請；補登球員須未登錄於任何 D LEAGUE 球隊，不得從其他參賽球隊轉入。'
  ]}
];
const DAY_MS = 86_400_000;
const TAIWAN_OFFSET_MS = 8 * 60 * 60 * 1000;
const taiwanDay = (now: number) => Math.floor((now + TAIWAN_OFFSET_MS) / DAY_MS);
const calendarDay = (month: number, day: number) => Date.UTC(2027, month - 1, day) / DAY_MS;
const transferWindows = [
  {league:'L1 / L2',dates:'01.11 – 01.20',effective:'01/21',start:calendarDay(1,11),end:calendarDay(1,20)},
  {league:'L3',dates:'02.01 – 02.10',effective:'02/11',start:calendarDay(2,1),end:calendarDay(2,10)},
];
const windowStatus = (today: number, start: number, end: number) => {
  if (today < start) return { label:'尚未開放', detail:`距離開放還有 ${start-today} 天`, open:false };
  if (today <= end) return { label:'申請中', detail:today === end ? '今日截止' : `距離截止還有 ${end-today} 天`, open:true };
  return { label:'已截止', detail:'本次轉會窗口已結束', open:false };
};
const removalTemplate = '球隊名稱：\n刪除球員姓名：\n球員背號：';

const TransferDocumentsPage: React.FC = () => {
  const regulationsUrl = getSeasonConfig('2026-27').regulationsUrl;
  const [today, setToday] = useState(() => taiwanDay(Date.now()));
  const [copyStatus, setCopyStatus] = useState<'idle'|'copied'|'failed'>('idle');
  useEffect(() => {
    const refresh = () => setToday(taiwanDay(Date.now()));
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timer = window.setTimeout(() => setCopyStatus('idle'), 2500);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);
  const copyRemovalTemplate = async () => {
    try {
      await navigator.clipboard.writeText(removalTemplate);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  };
  return (
    <div className="min-h-screen bg-neutral-50 text-brand-black">
      <div className="container mx-auto max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16">
        <header className="mb-8 md:mb-10">
          <p className="mb-3 font-display text-xs font-bold uppercase tracking-[0.18em] text-brand-blue md:text-sm">D LEAGUE 2026/27</p>
          <h1 className="font-display text-[32px] font-extrabold leading-tight md:text-6xl">轉會文件</h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 md:text-base">球員新增、刪除及跨隊轉會</p>
        </header>

        <section aria-labelledby="transfer-window" className="mb-12 md:mb-16">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="transfer-window" className="text-xl font-black md:text-2xl">轉會期間</h2>
            <span className="font-display text-sm font-semibold tabular-nums text-neutral-500">2027</span>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:gap-4">
            {transferWindows.map(item=>{
              const status = windowStatus(today, item.start, item.end);
              const detailParts = status.detail.split(/(\d+)/);
              return (
                <article key={item.league} className="min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-transparent text-brand-black">
                  <div className="px-4 py-4 md:px-5 md:py-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-base font-semibold leading-5 tracking-[0.08em]">{item.league}</p>
                      <span className={`inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium leading-4 ${status.open?'text-green-700':'text-neutral-500'}`}><span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${status.open?'bg-green-600':'bg-neutral-400'}`} />{status.label}</span>
                    </div>
                    <p className="mt-4 text-xs font-normal leading-5 text-neutral-500">轉會申請期間</p>
                    <p className="mt-1 font-display text-[34px] font-semibold leading-none tracking-tight tabular-nums min-[480px]:text-[28px] md:text-[38px]">{item.dates.split(" – ")[0]}<span className="mx-1 font-normal text-brand-black">–</span>{item.dates.split(" – ")[1]}</p>
                    <p className="mt-2 text-xs font-normal leading-5 tabular-nums text-neutral-500">{detailParts.map((part,index)=>/^\d+$/.test(part)?<span key={index} className="font-bold text-brand-blue">{part}</span>:part)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-neutral-200 px-4 py-3 md:px-5">
                    <span className="text-xs font-normal text-neutral-500">核准後生效日</span><span className="font-display text-base font-semibold tabular-nums text-brand-black">{item.effective}</span>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">跨級別轉會，以<strong className="font-semibold text-brand-black">轉入球隊</strong>所屬級別的轉會期間為準。</p>
        </section>

        <section aria-labelledby="transfer-process" className="mb-12 md:mb-16">
          <h2 id="transfer-process" className="mb-4 text-xl font-black md:text-2xl">你需要辦理什麼？</h2>
          <div className="grid gap-3 md:grid-cols-3 md:gap-4">
            {procedures.map(([number,title,description],index)=>{
              const file = index===0 ? files[0] : index===2 ? files[1] : null;
              const ActionIcon = [UserPlus, UserMinus, ArrowLeftRight][index];
              return (
                <article key={number} className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white ${!file || file.url ? 'transition-[transform,box-shadow,border-color] duration-[180ms] hover:border-neutral-300 hover:shadow-md motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none focus-within:border-brand-blue' : ''}`}>
                  <div className="flex flex-1 flex-col px-5 pb-5 pt-5 md:px-6 md:pt-6">
                    <ActionIcon size={28} strokeWidth={1.8} className="mb-4 text-brand-blue" aria-hidden="true" />
                    <h3 className="text-xl font-black">{title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-neutral-600">{description}</p>
                  </div>
                  <div className="min-h-[78px] border-t border-neutral-100 bg-neutral-50 px-5 py-3 md:px-6">
                    {file ? (
                      file.url ? (
                        <a href={file.url} download={file.format==='Excel'?'季中新增球員資料.xlsx':'D_LEAGUE_球員轉會三方同意書.pdf'} className="group flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold text-brand-blue transition-[color,transform] duration-[180ms] hover:text-brand-black motion-safe:active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2" aria-label={'下載'+file.title+'（'+file.format+'）'}>
                          <FileText size={19} aria-hidden="true" className="shrink-0" /><span className="min-w-0 flex-1">{index===0?'下載新增球員名冊':'下載三方同意書'}<span className="mt-0.5 block text-xs font-normal text-neutral-500">{file.format} · {file.format==='Excel'?'.xlsx':'.pdf'}</span></span><Download size={18} aria-hidden="true" className="shrink-0 transition-transform motion-safe:group-hover:translate-y-0.5 motion-reduce:transition-none" />
                        </a>
                      ) : (
                        <div className="flex min-h-11 items-center gap-3 text-sm text-neutral-600">
                          <FileText size={19} aria-hidden="true" className="shrink-0 text-neutral-500" />
                          <span className="min-w-0"><span className="font-bold text-brand-black">{file.title}</span><span className="mt-1 block text-xs text-neutral-500">{file.format} · 尚未開放下載</span></span>
                        </div>
                      )
                    ) : (
                      <div>
                        <button type="button" onClick={copyRemovalTemplate} className="group flex min-h-11 w-full items-center gap-3 rounded-sm text-left text-sm text-brand-blue transition-[color,transform] duration-[180ms] hover:text-brand-black motion-safe:active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2">
                          <MessageCircle size={19} aria-hidden="true" className="shrink-0" />
                          <span className="flex-1"><span className="font-bold">{copyStatus==='copied'?'已複製申請格式':'複製 LINE 申請格式'}</span><span className="mt-1 block text-xs font-normal text-neutral-500">免填文件</span></span>
                          {copyStatus==='copied'?<Check size={17} aria-hidden="true" />:<Copy size={17} aria-hidden="true" className="shrink-0 transition-transform motion-safe:group-hover:scale-110 motion-reduce:transition-none" />}
                        </button>
                        <span role="status" className="sr-only">{copyStatus==='copied'?'已複製，可貼到 LINE':copyStatus==='failed'?'無法自動複製，請手動複製下方文字':''}</span>
                        {copyStatus==='failed'&&<div className="mt-2"><p className="mb-2 text-xs text-neutral-600">無法自動複製，請選取下方文字。</p><textarea readOnly value={removalTemplate} onFocus={event=>event.currentTarget.select()} aria-label="LINE 申請格式" rows={3} className="w-full rounded-md border border-neutral-300 bg-white p-2 text-sm text-brand-black focus-visible:ring-2 focus-visible:ring-brand-blue" /></div>}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">需繳交文件者，不必繳交紙本。填妥或簽署完成的文件可使用電子檔（如 PDF、掃描檔），透過 LINE 私訊主辦單位，或寄至 Email：<a href={D_LEAGUE_EMAIL_URL} className="break-all font-semibold text-brand-blue underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue">{D_LEAGUE_EMAIL}</a>。</p>
          <p className="mt-3 text-xs leading-relaxed text-neutral-500 md:text-sm">由領隊私下提交資料給主辦單位，勿公開傳送球員個人資料。</p>
        </section>

        <section aria-labelledby="transfer-rules" className="mb-10 md:mb-14">
          <h2 id="transfer-rules" className="mb-5 text-xl font-black md:text-2xl">重要規定</h2>
          <div className="mb-4 rounded-xl border border-neutral-200 bg-white p-5 md:p-6">
            <ul className="space-y-2 text-xs leading-relaxed text-neutral-600 md:text-sm">
              <li><strong className="text-brand-black">12–20 人</strong>：異動後各隊仍須符合登錄人數。</li>
              <li><strong className="text-brand-black">一人一隊</strong>：不得同時登錄於不同球隊。</li>
              <li><strong className="text-brand-black">核准後生效</strong>：未核准或尚未生效，不得代表新隊出賽。</li>
              <li><strong className="text-brand-black">紀律紀錄保留</strong>：紅黃牌、停賽及紀律紀錄不因轉會消除。</li>
            </ul>
          </div>
          <div className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white">
            {rules.map(rule=>(
              <details key={rule.title} name="transfer-rules-accordion" className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue md:text-base [&::-webkit-details-marker]:hidden">
                  {rule.title}
                  <ChevronDown size={19} aria-hidden="true" className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <ul className="list-disc space-y-2 pb-5 pl-10 pr-5 text-sm leading-relaxed text-neutral-600 md:text-base">
                  {rule.items.map(item=><li key={item}>{item}</li>)}
                </ul>
              </details>
            ))}
          </div>
        </section>
        {regulationsUrl && <div className="text-sm leading-relaxed text-neutral-600"><p>完整規定以 2026/27 賽季競賽規程為準。</p><a href={regulationsUrl} target="_blank" rel="noopener noreferrer" className="group mt-1 inline-flex min-h-11 items-center gap-2 rounded-sm font-bold text-brand-blue transition-colors hover:text-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2">查看正式競賽規程 <ExternalLink size={15} aria-hidden="true" /></a></div>}
      </div>
    </div>
  );
};
export default TransferDocumentsPage;
