import React from 'react';
import { FileText, ExternalLink, ChevronDown, ArrowUpRight, MessageCircle } from 'lucide-react';
import { getSeasonConfig } from '../config/seasons';

const files: {title: string; format: string; description: string; url: string | null}[] = [
  {title:'季中新增球員資料',format:'Excel',description:'新增尚未登錄於其他 D LEAGUE 球隊的球員。',url:null},
  {title:'球員轉會三方同意書',format:'PDF',description:'跨隊轉會時，由球員及雙方球隊領隊簽署。',url:null},
];
const procedures = [
  ['01','新增球員','由領隊填寫季中新增球員 Excel 名冊，依主辦指示提交完整資料及清晰近照。球員須未登錄於其他 D LEAGUE 球隊。'],
  ['02','刪除球員','由領隊 LINE 私訊主辦單位，提供球員姓名及背號，不需填寫表單。'],
  ['03','跨隊轉會','由球員本人、原球隊領隊及新球隊領隊共同簽署三方同意書，再由轉入球隊領隊提交申請，並 LINE 告知新背號。'],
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
const TransferDocumentsPage: React.FC = () => {
  const regulationsUrl = getSeasonConfig('2026-27').regulationsUrl;
  return (
    <div className="min-h-screen bg-white text-brand-black">
      <div className="container mx-auto max-w-5xl px-4 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16">
        <header className="mb-10 md:mb-14">
          <p className="mb-3 font-display text-xs font-bold uppercase tracking-[0.18em] text-brand-blue md:text-sm">D LEAGUE / 2026–27</p>
          <h1 className="font-display text-[32px] font-extrabold leading-tight md:text-6xl">轉會文件</h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 md:text-base">球員新增、刪除及跨隊轉會</p>
        </header>

        <section aria-labelledby="transfer-window" className="mb-12 md:mb-16">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="transfer-window" className="text-xl font-black md:text-2xl">轉會期間</h2>
            <span className="font-display text-sm font-semibold tabular-nums text-neutral-500">2027</span>
          </div>
          <div className="grid grid-cols-2 gap-x-5 border-y border-neutral-200 py-5 md:gap-x-12 md:py-7">
            {[{league:'L1 / L2',dates:'01.11 – 01.20',effective:'01/21'},{league:'L3',dates:'02.01 – 02.10',effective:'02/11'}].map((item,index)=>(
              <div key={item.league} className={index===1?'min-w-0 border-l border-neutral-200 pl-4 md:pl-8':'min-w-0'}>
                <p className="font-display text-lg font-bold text-brand-blue md:text-xl">{item.league}</p>
                <p className="mt-2 font-display text-[clamp(1.15rem,5.3vw,2rem)] font-bold leading-tight tracking-tight tabular-nums md:text-4xl">{item.dates}</p>
                <p className="mt-3 text-xs text-neutral-600 md:text-sm">核准後 <strong className="font-bold tabular-nums text-brand-black">{item.effective}</strong> 生效</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">跨級別轉會，以<strong className="font-semibold text-brand-black">轉入球隊</strong>所屬級別的轉會期間為準。</p>
        </section>

        <section aria-labelledby="transfer-process" className="mb-12 md:mb-16">
          <h2 id="transfer-process" className="mb-4 text-xl font-black md:text-2xl">你需要辦理什麼？</h2>
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {procedures.map(([number,title,description],index)=>{
              const file = index===0 ? files[0] : index===2 ? files[1] : null;
              return (
                <article key={number} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6 md:py-6">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold md:text-xl">{title}</h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-600 md:text-base">{description}</p>
                  </div>
                  {file ? (
                    <div className="min-w-0 sm:text-right">
                      {file.url ? (
                        <a href={file.url} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold text-brand-blue transition-colors hover:text-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2" aria-label={file.title+'（'+file.format+'，開新視窗）'}>
                          <FileText size={17} aria-hidden="true" /><span>{file.format} · {file.title}</span><ArrowUpRight size={15} aria-hidden="true" className="shrink-0 transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none" />
                        </a>
                      ) : (
                        <div className="inline-flex min-h-11 items-center gap-2 text-sm text-neutral-600">
                          <FileText size={17} aria-hidden="true" className="shrink-0" />
                          <span><span className="font-semibold text-brand-black">{file.format} · {file.title}</span><span className="block text-xs text-neutral-500">尚未開放下載</span></span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-neutral-600 sm:justify-end"><MessageCircle size={17} aria-hidden="true" />LINE 通知 · 免填文件</div>
                  )}
                </article>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-neutral-500 md:text-sm">由領隊私下提交資料給主辦單位，勿公開傳送球員個人資料。</p>
        </section>

        <section aria-labelledby="transfer-rules" className="mb-10 md:mb-14">
          <h2 id="transfer-rules" className="mb-5 text-xl font-black md:text-2xl">重要規定</h2>
          <div className="mb-6 border-l-[3px] border-brand-blue pl-4 md:pl-6">
            <ul className="space-y-3 text-sm leading-relaxed text-neutral-600 md:text-base">
              <li><strong className="text-brand-black">12–20 人</strong>：異動後各隊仍須符合登錄人數。</li>
              <li><strong className="text-brand-black">一人一隊</strong>：不得同時登錄於不同球隊。</li>
              <li><strong className="text-brand-black">核准後生效</strong>：未核准或尚未生效，不得代表新隊出賽。</li>
              <li><strong className="text-brand-black">紀律紀錄保留</strong>：紅黃牌、停賽及紀律紀錄不因轉會消除。</li>
            </ul>
          </div>
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {rules.map(rule=>(
              <details key={rule.title} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-bold transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue md:text-base [&::-webkit-details-marker]:hidden">
                  {rule.title}
                  <ChevronDown size={19} aria-hidden="true" className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <ul className="list-disc space-y-2 pb-5 pl-5 pr-3 text-sm leading-relaxed text-neutral-600 md:text-base">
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
